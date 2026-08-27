// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IPyth} from "../interfaces/IPyth.sol";

/**
 * @title IGoldbitPriceFeed
 * @notice Minimal price-feed surface consumed by `OracleManagerV2`.
 */
interface IGoldbitPriceFeed {
    function getPriceData() external view returns (uint256 price, uint256 updatedAt);
}

/**
 * @title PythCacheAdapter
 * @author Goldbit
 * @notice Caches validated Pyth prices and exposes `IGoldbitPriceFeed` (18 decimals).
 * @dev Implements PythCacheAdapter Specification v1.0.
 *      Staleness is enforced by `OracleManagerV2` via per-asset `heartbeatSeconds`.
 */
contract PythCacheAdapter is IGoldbitPriceFeed {
    uint256 public constant GOLDBIT_PRICE_DECIMALS = 18;
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_CLOCK_SKEW = 15 minutes;
    uint256 public constant MAX_PRICE_AGE_SECONDS = 1 hours;

    struct CachedPrice {
        uint256 price18;
        uint256 publishTime;
    }

    IPyth public immutable pyth;
    bytes32 public immutable priceId;
    int32 public immutable expectedExpo;
    uint256 public immutable maxConfidenceBps;

    CachedPrice public cachedPrice;
    bool public cacheInitialized;

    error ZeroPythAddress();
    error InvalidPythContract();
    error ZeroPriceId();
    error CacheNotInitialized();
    error NonPositivePrice();
    error UnexpectedExpo();
    error ConfidenceTooWide();
    error InvalidPublishTime();
    error PriceOverflow();
    error PublishTimeNotAdvanced();

    event PythCacheAdapterDeployed(
        address indexed pyth,
        bytes32 indexed priceId,
        int32 expectedExpo,
        uint256 maxConfidenceBps,
        address indexed adapter
    );

    event PriceCached(bytes32 indexed priceId, uint256 price18, uint256 publishTime, uint64 conf);

    /**
     * @notice Deploys adapter wired to a single Pyth price feed.
     * @param pyth_ Pyth contract address on the target network.
     * @param priceId_ Pyth price feed identifier.
     * @param expectedExpo_ Expected exponent for this feed (manifest-validated at deploy).
     * @param maxConfidenceBps_ Maximum allowed confidence width in basis points of price magnitude.
     */
    constructor(address pyth_, bytes32 priceId_, int32 expectedExpo_, uint256 maxConfidenceBps_) {
        if (pyth_ == address(0)) {
            revert ZeroPythAddress();
        }
        if (priceId_ == bytes32(0)) {
            revert ZeroPriceId();
        }
        if (maxConfidenceBps_ == 0 || maxConfidenceBps_ > BPS_DENOMINATOR) {
            revert InvalidPythContract();
        }

        if (pyth_.code.length == 0) {
            revert InvalidPythContract();
        }

        IPyth pythContract = IPyth(pyth_);

        try pythContract.getPriceNoOlderThan(priceId_, MAX_PRICE_AGE_SECONDS) returns (IPyth.Price memory) {
            // Pyth surface validated at deploy when a price exists.
        } catch {
            revert InvalidPythContract();
        }

        pyth = pythContract;
        priceId = priceId_;
        expectedExpo = expectedExpo_;
        maxConfidenceBps = maxConfidenceBps_;

        emit PythCacheAdapterDeployed(pyth_, priceId_, expectedExpo_, maxConfidenceBps_, address(this));
    }

    /**
     * @notice Updates on-chain Pyth state and refreshes the local cache.
     * @param updateData Encoded Pyth price update payloads from Hermes/API.
     */
    function refresh(bytes[] calldata updateData) external payable {
        pyth.updatePriceFeeds{value: msg.value}(updateData);
        _writeCacheFromPyth();
    }

    /**
     * @notice Returns cached normalized price and Pyth `publishTime` as `updatedAt`.
     * @return price Price scaled to 18 decimals.
     * @return updatedAt Pyth publish timestamp (not `block.timestamp` of refresh).
     */
    function getPriceData() external view returns (uint256 price, uint256 updatedAt) {
        if (!cacheInitialized) {
            revert CacheNotInitialized();
        }

        price = cachedPrice.price18;
        updatedAt = cachedPrice.publishTime;
    }

    function _writeCacheFromPyth() internal {
        IPyth.Price memory pythPrice = pyth.getPriceNoOlderThan(priceId, MAX_PRICE_AGE_SECONDS);

        if (pythPrice.expo != expectedExpo) {
            revert UnexpectedExpo();
        }

        if (pythPrice.price <= 0) {
            revert NonPositivePrice();
        }

        uint256 publishTime = pythPrice.publishTime;
        if (publishTime == 0 || publishTime > block.timestamp + MAX_CLOCK_SKEW) {
            revert InvalidPublishTime();
        }

        _validateConfidence(uint256(uint64(pythPrice.conf)), uint256(int256(pythPrice.price)));

        uint256 price18 = _normalizeTo18Decimals(uint256(int256(pythPrice.price)), pythPrice.expo);
        if (price18 == 0) {
            revert NonPositivePrice();
        }

        if (cacheInitialized && publishTime <= cachedPrice.publishTime) {
            revert PublishTimeNotAdvanced();
        }

        cachedPrice = CachedPrice({price18: price18, publishTime: publishTime});
        cacheInitialized = true;

        emit PriceCached(priceId, price18, publishTime, pythPrice.conf);
    }

    function _validateConfidence(uint256 conf, uint256 priceMagnitude) internal view {
        if (conf == 0) {
            return;
        }

        uint256 confidenceBps = (conf * BPS_DENOMINATOR) / priceMagnitude;
        if (confidenceBps > maxConfidenceBps) {
            revert ConfidenceTooWide();
        }
    }

    function _normalizeTo18Decimals(uint256 magnitude, int32 expo) internal pure returns (uint256 price18) {
        int256 delta = int256(GOLDBIT_PRICE_DECIMALS) + int256(expo);

        if (delta >= 0) {
            uint256 scaleUp = 10 ** uint256(delta);
            if (magnitude > type(uint256).max / scaleUp) {
                revert PriceOverflow();
            }
            return magnitude * scaleUp;
        }

        uint256 scaleDown = 10 ** uint256(-delta);
        return magnitude / scaleDown;
    }
}
