// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IChainlinkAggregator} from "../interfaces/IChainlinkAggregator.sol";

/**
 * @title IGoldbitPriceFeed
 * @notice Minimal price-feed surface consumed by `OracleManagerV2`.
 */
interface IGoldbitPriceFeed {
    function getPriceData() external view returns (uint256 price, uint256 updatedAt);
}

/**
 * @title ChainlinkAdapter
 * @author Goldbit
 * @notice Normalizes Chainlink AggregatorV3 data to Goldbit `IGoldbitPriceFeed` (18 decimals).
 * @dev Implements ChainlinkAdapter Specification v1.0.
 *      Staleness is enforced by `OracleManagerV2` via per-asset `heartbeatSeconds`.
 */
contract ChainlinkAdapter is IGoldbitPriceFeed {
    uint256 public constant GOLDbit_PRICE_DECIMALS = 18;
    uint256 public constant MAX_CLOCK_SKEW = 15 minutes;

    /// @notice Chainlink aggregator (immutable).
    IChainlinkAggregator public immutable aggregator;

    /// @notice Feed decimals captured at deploy from `aggregator.decimals()`.
    uint8 public immutable feedDecimals;

    error ZeroAggregatorAddress();
    error InvalidAggregator();
    error IncompleteRound();
    error NonPositiveAnswer();
    error InvalidUpdatedAt();
    error PriceOverflow();

    event ChainlinkAdapterDeployed(address indexed aggregator, uint8 feedDecimals, address indexed adapter);

    /**
     * @notice Deploys adapter wired to a single Chainlink aggregator.
     * @param aggregator_ Chainlink Data Feed contract address.
     */
    constructor(address aggregator_) {
        if (aggregator_ == address(0)) {
            revert ZeroAggregatorAddress();
        }

        if (aggregator_.code.length == 0) {
            revert InvalidAggregator();
        }

        IChainlinkAggregator feed = IChainlinkAggregator(aggregator_);

        uint8 decimalsValue;
        try feed.decimals() returns (uint8 value) {
            decimalsValue = value;
        } catch {
            revert InvalidAggregator();
        }

        try feed.latestRoundData() returns (int256, int256, uint256, uint256, int256) {
            // Aggregator surface validated at deploy.
        } catch {
            revert InvalidAggregator();
        }

        aggregator = feed;
        feedDecimals = decimalsValue;
        emit ChainlinkAdapterDeployed(aggregator_, feedDecimals, address(this));
    }

    /**
     * @notice Returns normalized price and Chainlink `updatedAt` for the latest complete round.
     * @return price Price scaled to 18 decimals.
     * @return updatedAt Chainlink round `updatedAt` timestamp (not `block.timestamp`).
     */
    function getPriceData() external view returns (uint256 price, uint256 updatedAt) {
        (int256 roundId, int256 answer, , uint256 feedUpdatedAt, int256 answeredInRound) =
            aggregator.latestRoundData();

        if (answeredInRound < roundId) {
            revert IncompleteRound();
        }

        if (answer <= 0) {
            revert NonPositiveAnswer();
        }

        if (feedUpdatedAt == 0 || feedUpdatedAt > block.timestamp + MAX_CLOCK_SKEW) {
            revert InvalidUpdatedAt();
        }

        price = _normalizeTo18Decimals(uint256(answer));
        if (price == 0) {
            revert NonPositiveAnswer();
        }

        updatedAt = feedUpdatedAt;
    }

    /**
     * @notice Scales a positive raw answer to 18 decimals (rounds down when dividing).
     * @param rawAnswer Positive aggregator answer as unsigned magnitude.
     * @return price18 Normalized 18-decimal price.
     */
    function _normalizeTo18Decimals(uint256 rawAnswer) internal view returns (uint256 price18) {
        if (feedDecimals == GOLDbit_PRICE_DECIMALS) {
            return rawAnswer;
        }

        if (feedDecimals < GOLDbit_PRICE_DECIMALS) {
            uint256 scaleUp = 10 ** (GOLDbit_PRICE_DECIMALS - feedDecimals);
            if (rawAnswer > type(uint256).max / scaleUp) {
                revert PriceOverflow();
            }
            return rawAnswer * scaleUp;
        }

        uint256 scaleDown = 10 ** (feedDecimals - GOLDbit_PRICE_DECIMALS);
        return rawAnswer / scaleDown;
    }
}
