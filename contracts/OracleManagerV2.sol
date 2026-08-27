// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title IGoldbitPriceFeed
 * @notice Minimal price-feed interface for Goldbit oracle adapters.
 */
interface IGoldbitPriceFeed {
    function getPriceData() external view returns (uint256 price, uint256 updatedAt);
}

/**
 * @title OracleManagerV2
 * @author Goldbit
 * @notice Canonical on-chain registry and validator for Goldbit protocol market prices (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates operational functions when state is not `NORMAL`.
 *      `pauseAssetOracle` remains available during global `PAUSED` and `INCIDENT_REVIEW`.
 */
contract OracleManagerV2 is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Supported asset identifiers (bytes32)
    // -------------------------------------------------------------------------

    bytes32 public constant ASSET_GOLD = keccak256("GOLD");
    bytes32 public constant ASSET_SOVEREIGN = keccak256("SOVEREIGN");
    bytes32 public constant ASSET_USDC = keccak256("USDC");
    bytes32 public constant ASSET_BTC = keccak256("BTC");
    bytes32 public constant ASSET_ETH = keccak256("ETH");
    bytes32 public constant ASSET_SILVER = keccak256("SILVER");
    bytes32 public constant ASSET_PLATINUM = keccak256("PLATINUM");

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant DEFAULT_DEVIATION_THRESHOLD_BPS = 500;

    enum AssetStatus {
        ACTIVE,
        PAUSED
    }

    struct AssetFeedConfig {
        bytes32 assetId;
        address primaryFeed;
        address backupFeed;
        AssetStatus status;
        uint256 heartbeatSeconds;
    }

    struct OracleHealthReport {
        bool primaryHealthy;
        bool backupHealthy;
        bool deviationDetected;
        uint256 lastPrimaryUpdate;
        uint256 lastBackupUpdate;
    }

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    mapping(bytes32 => AssetFeedConfig) private _assetFeeds;
    uint256 public deviationThresholdBps;
    uint256[48] private __gap;

    error ZeroAddress();
    error AssetNotRegistered();
    error AssetAlreadyRegistered();
    error InvalidAssetId();
    error InvalidHeartbeat();
    error FeedNotConfigured();
    error AssetOraclePaused();
    error NonPositivePrice();
    error InvalidDeviationThreshold();
    error DuplicateFeedAddresses();
    error AssetAlreadyPaused();
    error AssetAlreadyActive();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);

    event AssetRegistered(
        bytes32 indexed assetId,
        address indexed primaryFeed,
        address indexed backupFeed,
        uint256 heartbeatSeconds,
        AssetStatus status
    );

    event PrimaryFeedUpdated(bytes32 indexed assetId, address indexed previousFeed, address indexed newFeed);
    event BackupFeedUpdated(bytes32 indexed assetId, address indexed previousFeed, address indexed newFeed);
    event HeartbeatUpdated(bytes32 indexed assetId, uint256 previousHeartbeat, uint256 newHeartbeat);
    event DeviationThresholdUpdated(uint256 previousThresholdBps, uint256 newThresholdBps);

    event OracleWarning(
        bytes32 indexed assetId,
        uint256 primaryPrice,
        uint256 backupPrice,
        uint256 deviationBps,
        uint256 thresholdBps
    );

    event OraclePaused(bytes32 indexed assetId, address indexed pausedBy);
    event OracleUnpaused(bytes32 indexed assetId, address indexed unpausedBy);

    /**
     * @notice Deploys OracleManagerV2 with emergency integration.
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     */
    constructor(address emergencyController_) Ownable(msg.sender) {
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        emergencyController = IEmergencyController(emergencyController_);
        deviationThresholdBps = DEFAULT_DEVIATION_THRESHOLD_BPS;
        emit EmergencyControllerLinked(emergencyController_);
    }

    // -------------------------------------------------------------------------
    // Emergency modifiers (Specification v1.0)
    // -------------------------------------------------------------------------

    /**
     * @dev Reverts with `ProtocolOperationsPaused` when `EmergencyController` is not `NORMAL`.
     *      See Goldbit Emergency Integration Specification v1.0, Section 6.
     */
    modifier whenOperationsActive() {
        _requireOperationsActive();
        _;
    }

    function _requireOperationsActive() internal view {
        if (!emergencyController.isNormal()) {
            revert ProtocolOperationsPaused();
        }
    }

    // -------------------------------------------------------------------------
    // Admin — asset feed lifecycle
    // -------------------------------------------------------------------------

    /**
     * @notice Registers a new asset feed configuration. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function registerAssetFeed(
        bytes32 assetId,
        address primaryFeed,
        address backupFeed,
        uint256 heartbeatSeconds,
        AssetStatus initialStatus
    ) external onlyOwner whenOperationsActive nonReentrant {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function updatePrimaryFeed(bytes32 assetId, address newPrimaryFeed)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function updateBackupFeed(bytes32 assetId, address newBackupFeed)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setHeartbeat(bytes32 assetId, uint256 newHeartbeatSeconds)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setDeviationThreshold(uint256 newThresholdBps)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        if (newThresholdBps > BPS_DENOMINATOR) {
            revert InvalidDeviationThreshold();
        }

        uint256 previousThresholdBps = deviationThresholdBps;
        deviationThresholdBps = newThresholdBps;

        emit DeviationThresholdUpdated(previousThresholdBps, newThresholdBps);
    }

    /**
     * @notice Emergency-pauses a single asset oracle. Owner only.
     * @dev Allowed during global `PAUSED` and `INCIDENT_REVIEW` per Specification v1.0 Section 6.
     *      Not gated by `whenOperationsActive`.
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function unpauseAssetOracle(bytes32 assetId) external onlyOwner whenOperationsActive nonReentrant {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function getPrimaryPrice(bytes32 assetId) external view returns (uint256 price) {
        _requireOperationsActive();
        AssetFeedConfig storage config = _requireRegistered(assetId);
        _requireAssetActive(config);

        (price, ) = _readAndValidateFeed(config.primaryFeed, config.heartbeatSeconds);
    }

    /**
     * @notice Returns the latest backup feed price for an active asset.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function getBackupPrice(bytes32 assetId) external view returns (uint256 price) {
        _requireOperationsActive();
        AssetFeedConfig storage config = _requireRegistered(assetId);
        _requireAssetActive(config);

        (price, ) = _readAndValidateFeed(config.backupFeed, config.heartbeatSeconds);
    }

    /**
     * @notice Returns a validated price using primary/backup failover and deviation checks.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function getValidatedPrice(bytes32 assetId)
        external
        whenOperationsActive
        nonReentrant
        returns (uint256 validatedPrice)
    {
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
    // Monitoring (ungated views)
    // -------------------------------------------------------------------------

    /**
     * @notice Returns real-time oracle health metrics for an asset.
     * @dev Available during global emergency pause per Specification v1.0 Section 6.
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

    function getAssetFeedConfig(bytes32 assetId) external view returns (AssetFeedConfig memory config) {
        config = _requireRegistered(assetId);
    }

    function isAssetRegistered(bytes32 assetId) external view returns (bool isRegistered) {
        isRegistered = _assetFeeds[assetId].assetId != bytes32(0);
    }

    // -------------------------------------------------------------------------
    // Internal
    // -------------------------------------------------------------------------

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

    function _calculateDeviationBps(uint256 priceA, uint256 priceB) internal pure returns (uint256 deviationBps) {
        uint256 midpoint = (priceA + priceB) / 2;
        if (midpoint == 0) {
            return 0;
        }

        uint256 absoluteDelta = priceA > priceB ? priceA - priceB : priceB - priceA;
        deviationBps = (absoluteDelta * BPS_DENOMINATOR) / midpoint;
    }

    function _requireRegistered(bytes32 assetId) internal view returns (AssetFeedConfig storage config) {
        config = _assetFeeds[assetId];
        if (config.assetId == bytes32(0)) {
            revert AssetNotRegistered();
        }
    }

    function _requireAssetActive(AssetFeedConfig storage config) internal view {
        if (config.status != AssetStatus.ACTIVE) {
            revert AssetOraclePaused();
        }
    }
}
