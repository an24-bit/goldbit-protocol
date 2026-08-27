// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title IGoldbitPriceFeed
 * @notice Minimal price-feed interface for Goldbit oracle adapters.
 * @dev Future provider-specific adapters (Chainlink, Pyth, RedStone, API3, TWAP engines)
 *      should implement this surface without changing `OracleManager` storage layout.
 */
interface IGoldbitPriceFeed {
    /**
     * @notice Returns the latest normalized price and update timestamp.
     * @return price Positive price with fixed protocol-wide decimals (e.g. 18).
     * @return updatedAt Unix timestamp of the last price update.
     */
    function getPriceData() external view returns (uint256 price, uint256 updatedAt);
}

/**
 * @title OracleManager
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `OracleManagerV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Canonical on-chain registry and validator for Goldbit protocol market prices.
 * @dev Single source of truth for asset pricing. Feed addresses are configured at runtime;
 *      no oracle provider addresses are hardcoded. `getValidatedPrice` is non-view because
 *      it may emit `OracleWarning` when primary/backup prices diverge beyond threshold.
 *
 * Validation failover policy (`getValidatedPrice`):
 *   - Both feeds unhealthy (stale, non-positive, or unreachable) → `"ALL_ORACLES_UNAVAILABLE"`.
 *   - Only backup unhealthy → return primary when primary is healthy.
 *   - Only primary unhealthy → return backup when backup is healthy.
 *   - Both healthy → deviation check; emit `OracleWarning` when threshold exceeded; return primary.
 *
 * Future integration extension points (not implemented in v1):
 *   - Chainlink AggregatorV3 adapters implementing `IGoldbitPriceFeed`
 *   - Pyth price account readers
 *   - RedStone payload consumers
 *   - API3 proxy readers
 *   - On-chain TWAP calculators
 */
contract OracleManager is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Supported asset identifiers (bytes32)
    // -------------------------------------------------------------------------

    /// @notice Asset identifier: Gold (PAXG sleeve).
    bytes32 public constant ASSET_GOLD = keccak256("GOLD");

    /// @notice Asset identifier: Sovereign reserves (OUSG / bIB01 sleeve).
    bytes32 public constant ASSET_SOVEREIGN = keccak256("SOVEREIGN");

    /// @notice Asset identifier: USDC liquid reserve sleeve.
    bytes32 public constant ASSET_USDC = keccak256("USDC");

    /// @notice Asset identifier: Bitcoin bluechip sleeve.
    bytes32 public constant ASSET_BTC = keccak256("BTC");

    /// @notice Asset identifier: Ethereum bluechip sleeve.
    bytes32 public constant ASSET_ETH = keccak256("ETH");

    /// @notice Asset identifier: Silver precious-metals sleeve.
    bytes32 public constant ASSET_SILVER = keccak256("SILVER");

    /// @notice Asset identifier: Platinum precious-metals sleeve.
    bytes32 public constant ASSET_PLATINUM = keccak256("PLATINUM");

    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Default primary/backup deviation threshold: 500 BPS (5%).
    uint256 public constant DEFAULT_DEVIATION_THRESHOLD_BPS = 500;

    // -------------------------------------------------------------------------
    // Asset lifecycle
    // -------------------------------------------------------------------------

    /// @notice Operational status of a registered asset oracle configuration.
    enum AssetStatus {
        ACTIVE,
        PAUSED
    }

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /**
     * @notice Per-asset oracle routing and liveness configuration.
     * @param assetId Canonical asset identifier (immutable after registration).
     * @param primaryFeed Primary price adapter address.
     * @param backupFeed Backup price adapter address.
     * @param status Lifecycle status (`ACTIVE` or `PAUSED`).
     * @param heartbeatSeconds Maximum allowed age of feed data in seconds.
     */
    struct AssetFeedConfig {
        bytes32 assetId;
        address primaryFeed;
        address backupFeed;
        AssetStatus status;
        uint256 heartbeatSeconds;
    }

    /**
     * @notice Oracle health report returned by `getOracleHealth`.
     * @param primaryHealthy True when the primary feed is configured, positive, and fresh.
     * @param backupHealthy True when the backup feed is configured, positive, and fresh.
     * @param deviationDetected True when both feeds are healthy and deviation exceeds threshold.
     * @param lastPrimaryUpdate Primary feed `updatedAt` timestamp (0 if unreachable).
     * @param lastBackupUpdate Backup feed `updatedAt` timestamp (0 if unreachable).
     */
    struct OracleHealthReport {
        bool primaryHealthy;
        bool backupHealthy;
        bool deviationDetected;
        uint256 lastPrimaryUpdate;
        uint256 lastBackupUpdate;
    }

    /// @notice Registered asset feeds keyed by `assetId`.
    mapping(bytes32 => AssetFeedConfig) private _assetFeeds;

    /// @notice Maximum allowed deviation between primary and backup prices (basis points).
    uint256 public deviationThresholdBps;

    /// @dev Storage gap for future upgradeable proxy implementations.
    uint256[48] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when a required address is zero.
    error ZeroAddress();

    /// @dev Thrown when an asset feed is not registered.
    error AssetNotRegistered();

    /// @dev Thrown when an asset feed is already registered.
    error AssetAlreadyRegistered();

    /// @dev Thrown when an asset identifier is zero.
    error InvalidAssetId();

    /// @dev Thrown when heartbeat seconds is zero.
    error InvalidHeartbeat();

    /// @dev Thrown when a price feed address is not configured.
    error FeedNotConfigured();

    /// @dev Thrown when an asset oracle is paused.
    error AssetOraclePaused();

    /// @dev Thrown when a feed returns a non-positive price.
    error NonPositivePrice();

    /// @dev Thrown when deviation threshold configuration is invalid.
    error InvalidDeviationThreshold();

    /// @dev Thrown when primary and backup feeds resolve to the same address.
    error DuplicateFeedAddresses();

    /// @dev Thrown when `pauseAssetOracle` is called on an already paused asset.
    error AssetAlreadyPaused();

    /// @dev Thrown when `unpauseAssetOracle` is called on an already active asset.
    error AssetAlreadyActive();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when a new asset feed configuration is registered.
     * @param assetId Canonical asset identifier.
     * @param primaryFeed Primary adapter address.
     * @param backupFeed Backup adapter address.
     * @param heartbeatSeconds Configured heartbeat window in seconds.
     * @param status Initial lifecycle status.
     */
    event AssetRegistered(
        bytes32 indexed assetId,
        address indexed primaryFeed,
        address indexed backupFeed,
        uint256 heartbeatSeconds,
        AssetStatus status
    );

    /**
     * @notice Emitted when the primary feed address is updated.
     * @param assetId Canonical asset identifier.
     * @param previousFeed Prior primary feed address.
     * @param newFeed New primary feed address.
     */
    event PrimaryFeedUpdated(bytes32 indexed assetId, address indexed previousFeed, address indexed newFeed);

    /**
     * @notice Emitted when the backup feed address is updated.
     * @param assetId Canonical asset identifier.
     * @param previousFeed Prior backup feed address.
     * @param newFeed New backup feed address.
     */
    event BackupFeedUpdated(bytes32 indexed assetId, address indexed previousFeed, address indexed newFeed);

    /**
     * @notice Emitted when the heartbeat window for an asset is updated.
     * @param assetId Canonical asset identifier.
     * @param previousHeartbeat Prior heartbeat in seconds.
     * @param newHeartbeat New heartbeat in seconds.
     */
    event HeartbeatUpdated(bytes32 indexed assetId, uint256 previousHeartbeat, uint256 newHeartbeat);

    /**
     * @notice Emitted when the global deviation threshold is updated.
     * @param previousThresholdBps Prior threshold in basis points.
     * @param newThresholdBps New threshold in basis points.
     */
    event DeviationThresholdUpdated(uint256 previousThresholdBps, uint256 newThresholdBps);

    /**
     * @notice Emitted when primary and backup prices diverge beyond `deviationThresholdBps`.
     * @param assetId Canonical asset identifier.
     * @param primaryPrice Observed primary feed price.
     * @param backupPrice Observed backup feed price.
     * @param deviationBps Computed deviation in basis points.
     * @param thresholdBps Active deviation threshold in basis points.
     */
    event OracleWarning(
        bytes32 indexed assetId,
        uint256 primaryPrice,
        uint256 backupPrice,
        uint256 deviationBps,
        uint256 thresholdBps
    );

    /**
     * @notice Emitted when an asset oracle is emergency-paused by the owner.
     * @param assetId Canonical asset identifier.
     * @param pausedBy Address that initiated the pause (`msg.sender`).
     */
    event OraclePaused(bytes32 indexed assetId, address indexed pausedBy);

    /**
     * @notice Emitted when a paused asset oracle is resumed by the owner.
     * @param assetId Canonical asset identifier.
     * @param unpausedBy Address that initiated the unpause (`msg.sender`).
     */
    event OracleUnpaused(bytes32 indexed assetId, address indexed unpausedBy);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys the oracle manager with the default 5% deviation threshold.
     * @dev Sets `deviationThresholdBps` to `DEFAULT_DEVIATION_THRESHOLD_BPS` (500 BPS).
     */
    constructor() Ownable(msg.sender) {
        deviationThresholdBps = DEFAULT_DEVIATION_THRESHOLD_BPS;
    }

    // -------------------------------------------------------------------------
    // Admin — asset feed lifecycle
    // -------------------------------------------------------------------------

    /**
     * @notice Registers a new asset feed configuration. Owner only.
     * @dev Reverts on duplicate `assetId`, zero feeds, equal primary/backup addresses,
     *      or zero heartbeat. New assets should typically start as `AssetStatus.ACTIVE`.
     * @param assetId Canonical asset identifier (e.g. `ASSET_GOLD`).
     * @param primaryFeed Primary `IGoldbitPriceFeed` adapter (no hardcoded vendor addresses).
     * @param backupFeed Backup `IGoldbitPriceFeed` adapter (must differ from primary).
     * @param heartbeatSeconds Maximum allowed staleness window in seconds (must be > 0).
     * @param initialStatus Initial lifecycle status (`ACTIVE` or `PAUSED`).
     */
    function registerAssetFeed(
        bytes32 assetId,
        address primaryFeed,
        address backupFeed,
        uint256 heartbeatSeconds,
        AssetStatus initialStatus
    ) external onlyOwner nonReentrant {
        if (assetId == bytes32(0)) {
            revert InvalidAssetId();
        }
        if (primaryFeed == address(0) || backupFeed == address(0)) {
            revert ZeroAddress();
        }
        if (primaryFeed == backupFeed) {
            revert DuplicateFeedAddresses();
        }
        if (heartbeatSeconds == 0) {
            revert InvalidHeartbeat();
        }
        if (_assetFeeds[assetId].assetId != bytes32(0)) {
            revert AssetAlreadyRegistered();
        }

        _assetFeeds[assetId] = AssetFeedConfig({
            assetId: assetId,
            primaryFeed: primaryFeed,
            backupFeed: backupFeed,
            status: initialStatus,
            heartbeatSeconds: heartbeatSeconds
        });

        emit AssetRegistered(assetId, primaryFeed, backupFeed, heartbeatSeconds, initialStatus);
    }

    /**
     * @notice Updates the primary feed for a registered asset. Owner only.
     * @dev Reverts if `newPrimaryFeed` is zero or matches the configured backup feed.
     * @param assetId Canonical asset identifier.
     * @param newPrimaryFeed New primary adapter address.
     */
    function updatePrimaryFeed(bytes32 assetId, address newPrimaryFeed) external onlyOwner nonReentrant {
        if (newPrimaryFeed == address(0)) {
            revert ZeroAddress();
        }

        AssetFeedConfig storage config = _requireRegistered(assetId);
        if (newPrimaryFeed == config.backupFeed) {
            revert DuplicateFeedAddresses();
        }

        address previousFeed = config.primaryFeed;
        config.primaryFeed = newPrimaryFeed;

        emit PrimaryFeedUpdated(assetId, previousFeed, newPrimaryFeed);
    }

    /**
     * @notice Updates the backup feed for a registered asset. Owner only.
     * @dev Reverts if `newBackupFeed` is zero or matches the configured primary feed.
     * @param assetId Canonical asset identifier.
     * @param newBackupFeed New backup adapter address.
     */
    function updateBackupFeed(bytes32 assetId, address newBackupFeed) external onlyOwner nonReentrant {
        if (newBackupFeed == address(0)) {
            revert ZeroAddress();
        }

        AssetFeedConfig storage config = _requireRegistered(assetId);
        if (newBackupFeed == config.primaryFeed) {
            revert DuplicateFeedAddresses();
        }

        address previousFeed = config.backupFeed;
        config.backupFeed = newBackupFeed;

        emit BackupFeedUpdated(assetId, previousFeed, newBackupFeed);
    }

    /**
     * @notice Updates the heartbeat window for a registered asset. Owner only.
     * @param assetId Canonical asset identifier.
     * @param newHeartbeatSeconds New maximum data age in seconds (must be > 0).
     */
    function setHeartbeat(bytes32 assetId, uint256 newHeartbeatSeconds) external onlyOwner nonReentrant {
        if (newHeartbeatSeconds == 0) {
            revert InvalidHeartbeat();
        }

        AssetFeedConfig storage config = _requireRegistered(assetId);
        uint256 previousHeartbeat = config.heartbeatSeconds;
        config.heartbeatSeconds = newHeartbeatSeconds;

        emit HeartbeatUpdated(assetId, previousHeartbeat, newHeartbeatSeconds);
    }

    /**
     * @notice Updates the global primary/backup deviation threshold. Owner only.
     * @param newThresholdBps New threshold in basis points (e.g. 500 = 5%, max 10_000).
     */
    function setDeviationThreshold(uint256 newThresholdBps) external onlyOwner nonReentrant {
        if (newThresholdBps > BPS_DENOMINATOR) {
            revert InvalidDeviationThreshold();
        }

        uint256 previousThresholdBps = deviationThresholdBps;
        deviationThresholdBps = newThresholdBps;

        emit DeviationThresholdUpdated(previousThresholdBps, newThresholdBps);
    }

    /**
     * @notice Emergency-pauses a single asset oracle without affecting other assets. Owner only.
     * @dev Paused assets reject price reads via `_requireAssetActive` but remain configurable.
     * @param assetId Canonical asset identifier.
     */
    function pauseAssetOracle(bytes32 assetId) external onlyOwner nonReentrant {
        AssetFeedConfig storage config = _requireRegistered(assetId);
        if (config.status == AssetStatus.PAUSED) {
            revert AssetAlreadyPaused();
        }

        config.status = AssetStatus.PAUSED;
        emit OraclePaused(assetId, msg.sender);
    }

    /**
     * @notice Resumes a previously paused asset oracle. Owner only.
     * @param assetId Canonical asset identifier.
     */
    function unpauseAssetOracle(bytes32 assetId) external onlyOwner nonReentrant {
        AssetFeedConfig storage config = _requireRegistered(assetId);
        if (config.status == AssetStatus.ACTIVE) {
            revert AssetAlreadyActive();
        }

        config.status = AssetStatus.ACTIVE;
        emit OracleUnpaused(assetId, msg.sender);
    }

    // -------------------------------------------------------------------------
    // Price reads
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the latest primary feed price for an active asset.
     * @dev Reverts with `"STALE_ORACLE_DATA"` when the primary feed is stale.
     * @param assetId Canonical asset identifier.
     * @return price Latest positive primary price.
     */
    function getPrimaryPrice(bytes32 assetId) external view returns (uint256 price) {
        AssetFeedConfig storage config = _requireRegistered(assetId);
        _requireAssetActive(config);

        (price, ) = _readAndValidateFeed(config.primaryFeed, config.heartbeatSeconds);
    }

    /**
     * @notice Returns the latest backup feed price for an active asset.
     * @dev Reverts with `"STALE_ORACLE_DATA"` when the backup feed is stale.
     * @param assetId Canonical asset identifier.
     * @return price Latest positive backup price.
     */
    function getBackupPrice(bytes32 assetId) external view returns (uint256 price) {
        AssetFeedConfig storage config = _requireRegistered(assetId);
        _requireAssetActive(config);

        (price, ) = _readAndValidateFeed(config.backupFeed, config.heartbeatSeconds);
    }

    /**
     * @notice Returns a validated price using primary/backup failover and deviation checks.
     * @dev Not `view` because excessive primary/backup deviation emits `OracleWarning`.
     *      Failover policy:
     *        - Both feeds unhealthy → `"ALL_ORACLES_UNAVAILABLE"`.
     *        - Backup unhealthy → return primary when healthy.
     *        - Primary unhealthy → return backup when healthy.
     *        - Both healthy → deviation check; return primary.
     * @param assetId Canonical asset identifier.
     * @return validatedPrice Validated price from the selected healthy feed.
     */
    function getValidatedPrice(bytes32 assetId) external nonReentrant returns (uint256 validatedPrice) {
        AssetFeedConfig storage config = _requireRegistered(assetId);
        _requireAssetActive(config);

        (uint256 primaryPrice, , bool primaryHealthy) =
            _probeFeed(config.primaryFeed, config.heartbeatSeconds);
        (uint256 backupPrice, , bool backupHealthy) = _probeFeed(config.backupFeed, config.heartbeatSeconds);

        if (!primaryHealthy && !backupHealthy) {
            revert("ALL_ORACLES_UNAVAILABLE");
        }

        if (primaryHealthy && backupHealthy) {
            uint256 deviationBps = _calculateDeviationBps(primaryPrice, backupPrice);
            if (deviationBps > deviationThresholdBps) {
                emit OracleWarning(assetId, primaryPrice, backupPrice, deviationBps, deviationThresholdBps);
            }
            return primaryPrice;
        }

        if (primaryHealthy) {
            return primaryPrice;
        }

        return backupPrice;
    }

    // -------------------------------------------------------------------------
    // Monitoring
    // -------------------------------------------------------------------------

    /**
     * @notice Returns real-time oracle health metrics for an asset.
     * @dev Non-reverting probe suitable for institutional monitoring and PostgreSQL pipelines.
     *      `deviationDetected` is evaluated only when both feeds are healthy.
     * @param assetId Canonical asset identifier.
     * @return report Oracle health report struct.
     */
    function getOracleHealth(bytes32 assetId) external view returns (OracleHealthReport memory report) {
        AssetFeedConfig storage config = _requireRegistered(assetId);

        uint256 primaryPrice;
        uint256 backupPrice;

        (primaryPrice, report.lastPrimaryUpdate, report.primaryHealthy) =
            _probeFeed(config.primaryFeed, config.heartbeatSeconds);
        (backupPrice, report.lastBackupUpdate, report.backupHealthy) =
            _probeFeed(config.backupFeed, config.heartbeatSeconds);

        if (report.primaryHealthy && report.backupHealthy) {
            uint256 deviationBps = _calculateDeviationBps(primaryPrice, backupPrice);
            report.deviationDetected = deviationBps > deviationThresholdBps;
        }
    }

    // -------------------------------------------------------------------------
    // Views — configuration
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the full feed configuration for an asset.
     * @param assetId Canonical asset identifier.
     * @return config Stored `AssetFeedConfig` struct.
     */
    function getAssetFeedConfig(bytes32 assetId) external view returns (AssetFeedConfig memory config) {
        config = _requireRegistered(assetId);
    }

    /**
     * @notice Returns whether an asset feed is registered.
     * @param assetId Canonical asset identifier.
     * @return isRegistered True if the asset has been registered.
     */
    function isAssetRegistered(bytes32 assetId) external view returns (bool isRegistered) {
        isRegistered = _assetFeeds[assetId].assetId != bytes32(0);
    }

    // -------------------------------------------------------------------------
    // Internal — feed IO and validation
    // -------------------------------------------------------------------------

    /**
     * @notice Probes a feed without reverting on staleness or adapter failures.
     * @dev Uses `try/catch` to prevent malicious or broken feeds from bricking health checks.
     * @param feed `IGoldbitPriceFeed` adapter address.
     * @param heartbeatSeconds Maximum allowed data age.
     * @return price Latest reported price (0 when unhealthy).
     * @return updatedAt Latest reported timestamp (0 when unreachable).
     * @return healthy True when feed is configured, positive, and not stale.
     */
    function _probeFeed(
        address feed,
        uint256 heartbeatSeconds
    ) internal view returns (uint256 price, uint256 updatedAt, bool healthy) {
        if (feed == address(0)) {
            return (0, 0, false);
        }

        try IGoldbitPriceFeed(feed).getPriceData() returns (uint256 fetchedPrice, uint256 fetchedUpdatedAt) {
            price = fetchedPrice;
            updatedAt = fetchedUpdatedAt;

            if (price == 0) {
                return (price, updatedAt, false);
            }

            if (block.timestamp > updatedAt + heartbeatSeconds) {
                return (price, updatedAt, false);
            }

            healthy = true;
        } catch {
            return (0, 0, false);
        }
    }

    /**
     * @notice Reads and strictly validates a single configured price feed.
     * @dev Used by single-feed getters that must fail fast on stale data.
     * @param feed `IGoldbitPriceFeed` adapter address.
     * @param heartbeatSeconds Maximum allowed data age.
     * @return price Positive latest price.
     * @return updatedAt Feed update timestamp.
     */
    function _readAndValidateFeed(
        address feed,
        uint256 heartbeatSeconds
    ) internal view returns (uint256 price, uint256 updatedAt) {
        bool healthy;
        (price, updatedAt, healthy) = _probeFeed(feed, heartbeatSeconds);

        if (feed == address(0)) {
            revert FeedNotConfigured();
        }
        if (price == 0) {
            revert NonPositivePrice();
        }
        if (!healthy) {
            revert("STALE_ORACLE_DATA");
        }
    }

    /**
     * @notice Computes symmetric deviation between two prices in basis points.
     * @param priceA First price.
     * @param priceB Second price.
     * @return deviationBps Absolute deviation relative to the midpoint, in BPS.
     */
    function _calculateDeviationBps(uint256 priceA, uint256 priceB) internal pure returns (uint256 deviationBps) {
        uint256 midpoint = (priceA + priceB) / 2;
        if (midpoint == 0) {
            return 0;
        }

        uint256 absoluteDelta = priceA > priceB ? priceA - priceB : priceB - priceA;
        deviationBps = (absoluteDelta * BPS_DENOMINATOR) / midpoint;
    }

    /**
     * @notice Loads a registered asset configuration or reverts.
     * @param assetId Canonical asset identifier.
     * @return config Storage reference to the asset configuration.
     */
    function _requireRegistered(bytes32 assetId) internal view returns (AssetFeedConfig storage config) {
        config = _assetFeeds[assetId];
        if (config.assetId == bytes32(0)) {
            revert AssetNotRegistered();
        }
    }

    /**
     * @notice Ensures an asset oracle is active (not emergency-paused).
     * @param config Asset feed configuration.
     */
    function _requireAssetActive(AssetFeedConfig storage config) internal view {
        if (config.status != AssetStatus.ACTIVE) {
            revert AssetOraclePaused();
        }
    }

    // -------------------------------------------------------------------------
    // Future oracle integrations — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // The following internal hooks are reserved for provider-specific adapters.
    // They are intentionally NOT implemented in this version to keep the core
    // contract provider-agnostic. Deploy thin adapter contracts that implement
    // `IGoldbitPriceFeed` and wire their addresses via `registerAssetFeed`.
    //
    //   function _readChainlinkAggregator(address feed) internal view returns (uint256, uint256);
    //   function _readPythPrice(bytes32 priceId) internal view returns (uint256, uint256);
    //   function _readRedStonePayload(bytes calldata payload) internal view returns (uint256, uint256);
    //   function _readApi3Proxy(address proxy) internal view returns (uint256, uint256);
    //   function _computeTWAP(address pool, uint32 window) internal view returns (uint256, uint256);
    //
    // -------------------------------------------------------------------------
}
