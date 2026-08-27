// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title IOracleManager
 * @notice Minimal read surface required by `RulesEngineV2` from `OracleManager` / `OracleManagerV2`.
 */
interface IOracleManager {
    /**
     * @notice Returns a validated price after oracle failover and deviation checks.
     * @param assetId Canonical asset identifier.
     * @return validatedPrice Validated positive price.
     */
    function getValidatedPrice(bytes32 assetId) external returns (uint256 validatedPrice);

    /**
     * @notice Returns whether an asset feed is registered in the oracle manager.
     * @param assetId Canonical asset identifier.
     * @return isRegistered True when the asset exists.
     */
    function isAssetRegistered(bytes32 assetId) external view returns (bool isRegistered);
}

/**
 * @title RulesEngineV2
 * @author Goldbit
 * @notice Protocol decision layer for Goldbit asset sleeves (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates operational functions when state is not `NORMAL`.
 *      Monitoring views (`getSleeveRecord`, `checkRecoveryConditions`, etc.) remain available during pause.
 *
 * State machine:
 *   ACTIVE → (drawdown) → SAFETY_EXIT → (monitoring start) → RECOVERY_MONITOR → (recovery) → ACTIVE
 */
contract RulesEngineV2 is Ownable, ReentrancyGuard {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_DRAWDOWN_BPS = 700;

    enum SleeveState {
        ACTIVE,
        SAFETY_EXIT,
        RECOVERY_MONITOR
    }

    struct SleeveRecord {
        bytes32 assetId;
        SleeveState currentState;
        uint256 highWaterMark;
        uint256 drawdownTriggeredAt;
        uint256 recoveryMonitoringStartedAt;
    }

    struct RecoveryConditionFlags {
        bool priceAboveReentryHurdle;
    }

    /// @notice Canonical oracle manager used for validated pricing.
    IOracleManager public immutable oracleManager;

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    /// @notice Immutable recovery coordinator authorized to update recovery condition flags.
    address public immutable recoveryCoordinator;

    mapping(bytes32 => SleeveRecord) private _sleeves;
    mapping(bytes32 => RecoveryConditionFlags) private _recoveryConditions;
    mapping(bytes32 => uint256) private _allTimeHigh;
    mapping(bytes32 => uint256) private _reentryHurdle;

    mapping(bytes32 => uint256[8]) private _emaEngineReserved;
    mapping(bytes32 => uint256[8]) private _volatilityEngineReserved;
    mapping(bytes32 => uint256[8]) private _analyticsEngineReserved;
    mapping(bytes32 => uint256[8]) private _monitoringEngineReserved;

    uint256[42] private __gap;

    error ZeroAddress();
    error InvalidAssetId();
    error InvalidHighWaterMark();
    error SleeveNotRegistered();
    error SleeveAlreadyRegistered();
    error OracleAssetNotRegistered();
    error InvalidStateForOperation();
    error DrawdownNotConfirmed();
    error RecoveryConditionsNotMet();
    error NoNewHighWaterMark();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();
    error UnauthorizedRecoveryCoordinator();

    event EmergencyControllerLinked(address indexed emergencyController);

    event RecoveryConditionsUpdated(bytes32 indexed assetId, RecoveryConditionFlags flags);

    event AssetRegistered(bytes32 indexed assetId, uint256 initialHighWaterMark);

    event HighWaterMarkUpdated(
        bytes32 indexed assetId,
        uint256 previousMark,
        uint256 newMark,
        uint256 validatedPrice
    );

    event DrawdownDetected(
        bytes32 indexed assetId,
        uint256 highWaterMark,
        uint256 validatedPrice,
        uint256 drawdownBps
    );

    event SafetyExitTriggered(
        bytes32 indexed assetId,
        uint256 triggeredAt,
        uint256 validatedPrice,
        uint256 drawdownBps
    );

    event RecoveryMonitoringStarted(bytes32 indexed assetId, uint256 monitoringStartedAt);

    event ReentryHurdleSet(bytes32 indexed assetId, uint256 reentryHurdlePrice);

    event RecoveryConditionsMet(bytes32 indexed assetId);

    event RecoveryTriggered(bytes32 indexed assetId, uint256 newHighWaterMark, uint256 validatedPrice);

    /**
     * @notice Deploys RulesEngineV2 with oracle, emergency, and recovery coordinator integration.
     * @param oracleManagerAddress Address of the deployed `OracleManager` or `OracleManagerV2`.
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     * @param recoveryCoordinator_ Address of the deployed `RecoveryCoordinatorV2`.
     */
    constructor(
        address oracleManagerAddress,
        address emergencyController_,
        address recoveryCoordinator_
    ) Ownable(msg.sender) {
        if (oracleManagerAddress == address(0)) {
            revert ZeroAddress();
        }
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        if (recoveryCoordinator_ == address(0)) {
            revert ZeroAddress();
        }
        oracleManager = IOracleManager(oracleManagerAddress);
        emergencyController = IEmergencyController(emergencyController_);
        recoveryCoordinator = recoveryCoordinator_;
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
    // Admin
    // -------------------------------------------------------------------------

    /**
     * @notice Registers a new asset sleeve for protocol decision tracking. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     *      Sleeve must already be registered in `OracleManager`. Starts in `ACTIVE` state.
     */
    function registerAsset(bytes32 assetId, uint256 initialHighWaterMark)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        if (assetId == bytes32(0)) {
            revert InvalidAssetId();
        }
        if (initialHighWaterMark == 0) {
            revert InvalidHighWaterMark();
        }
        if (_sleeves[assetId].assetId != bytes32(0)) {
            revert SleeveAlreadyRegistered();
        }
        if (!oracleManager.isAssetRegistered(assetId)) {
            revert OracleAssetNotRegistered();
        }

        _sleeves[assetId] = SleeveRecord({
            assetId: assetId,
            currentState: SleeveState.ACTIVE,
            highWaterMark: initialHighWaterMark,
            drawdownTriggeredAt: 0,
            recoveryMonitoringStartedAt: 0
        });
        _allTimeHigh[assetId] = initialHighWaterMark;

        emit AssetRegistered(assetId, initialHighWaterMark);
    }

    // -------------------------------------------------------------------------
    // Decision functions
    // -------------------------------------------------------------------------

    /**
     * @notice Updates the stored high-water mark when a new validated peak is observed.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function updateHighWaterMark(bytes32 assetId) external whenOperationsActive nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.ACTIVE) {
            revert InvalidStateForOperation();
        }

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        if (validatedPrice <= sleeve.highWaterMark) {
            revert NoNewHighWaterMark();
        }

        uint256 previousMark = sleeve.highWaterMark;
        sleeve.highWaterMark = validatedPrice;
        _observeAllTimeHigh(assetId, validatedPrice);

        emit HighWaterMarkUpdated(assetId, previousMark, validatedPrice, validatedPrice);
    }

    /**
     * @notice Checks whether the sleeve has breached the 7% drawdown threshold.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function checkDrawdown(bytes32 assetId) public whenOperationsActive nonReentrant returns (bool isDrawdown) {
        SleeveRecord storage sleeve = _requireRegistered(assetId);

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        _observeAllTimeHigh(assetId, validatedPrice);
        isDrawdown = _isDrawdownBreached(sleeve.highWaterMark, validatedPrice);
    }

    /**
     * @notice Triggers a safety exit decision when drawdown is confirmed.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function triggerSafetyExit(bytes32 assetId) external whenOperationsActive nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.ACTIVE) {
            revert InvalidStateForOperation();
        }

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        _observeAllTimeHigh(assetId, validatedPrice);
        uint256 highWaterMark = sleeve.highWaterMark;

        if (!_isDrawdownBreached(highWaterMark, validatedPrice)) {
            revert DrawdownNotConfirmed();
        }

        uint256 drawdownBps = _calculateDrawdownBps(highWaterMark, validatedPrice);

        sleeve.currentState = SleeveState.SAFETY_EXIT;
        sleeve.drawdownTriggeredAt = block.timestamp;
        sleeve.recoveryMonitoringStartedAt = 0;
        _reentryHurdle[assetId] = _allTimeHigh[assetId];

        emit DrawdownDetected(assetId, highWaterMark, validatedPrice, drawdownBps);
        emit SafetyExitTriggered(assetId, block.timestamp, validatedPrice, drawdownBps);
        emit ReentryHurdleSet(assetId, _reentryHurdle[assetId]);
    }

    /**
     * @notice Starts recovery monitoring for a sleeve after safety exit.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function startRecoveryMonitoring(bytes32 assetId) external whenOperationsActive nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.SAFETY_EXIT) {
            revert InvalidStateForOperation();
        }

        sleeve.currentState = SleeveState.RECOVERY_MONITOR;
        sleeve.recoveryMonitoringStartedAt = block.timestamp;

        emit RecoveryMonitoringStarted(assetId, block.timestamp);
    }

    /**
     * @notice Updates recovery condition flags for an asset. `RecoveryCoordinatorV2` only.
     * @param assetId Canonical asset identifier.
     * @param flags Recovery condition flags written by the coordinator.
     */
    function updateRecoveryConditions(bytes32 assetId, RecoveryConditionFlags calldata flags) external {
        if (msg.sender != recoveryCoordinator) {
            revert UnauthorizedRecoveryCoordinator();
        }
        _requireRegistered(assetId);
        _recoveryConditions[assetId] = flags;
        emit RecoveryConditionsUpdated(assetId, flags);
    }

    /**
     * @notice Evaluates recovery conditions from coordinator-maintained flags.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW` (view-only monitoring).
     */
    function checkRecoveryConditions(bytes32 assetId) public view returns (bool conditionsMet) {
        _requireRegistered(assetId);

        RecoveryConditionFlags storage flags = _recoveryConditions[assetId];
        conditionsMet = flags.priceAboveReentryHurdle;
    }

    /**
     * @notice Approves recovery and returns a sleeve to active state.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function triggerRecovery(bytes32 assetId) external whenOperationsActive nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.RECOVERY_MONITOR) {
            revert InvalidStateForOperation();
        }

        if (!checkRecoveryConditions(assetId)) {
            revert RecoveryConditionsNotMet();
        }

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);

        sleeve.currentState = SleeveState.ACTIVE;
        sleeve.highWaterMark = validatedPrice;
        sleeve.drawdownTriggeredAt = 0;
        sleeve.recoveryMonitoringStartedAt = 0;
        _reentryHurdle[assetId] = 0;
        delete _recoveryConditions[assetId];
        _observeAllTimeHigh(assetId, validatedPrice);

        emit RecoveryConditionsMet(assetId);
        emit RecoveryTriggered(assetId, validatedPrice, validatedPrice);
    }

    // -------------------------------------------------------------------------
    // Views (allowed during global pause)
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the full sleeve record for an asset.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getSleeveRecord(bytes32 assetId) external view returns (SleeveRecord memory sleeve) {
        sleeve = _requireRegistered(assetId);
    }

    /**
     * @notice Returns recovery placeholder flags for an asset.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getRecoveryConditionFlags(bytes32 assetId) external view returns (RecoveryConditionFlags memory flags) {
        _requireRegistered(assetId);
        flags = _recoveryConditions[assetId];
    }

    /**
     * @notice Returns whether a sleeve is registered in the rules engine.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function isSleeveRegistered(bytes32 assetId) external view returns (bool isRegistered) {
        isRegistered = _sleeves[assetId].assetId != bytes32(0);
    }

    /**
     * @notice Computes the drawdown floor price for a given high-water mark.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getDrawdownFloorPrice(uint256 highWaterMark) external pure returns (uint256 floorPrice) {
        floorPrice = (highWaterMark * (BPS_DENOMINATOR - MAX_DRAWDOWN_BPS)) / BPS_DENOMINATOR;
    }

    /**
     * @notice Returns the reentry hurdle price set at safety exit (all-time high at cut).
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getReentryHurdlePrice(bytes32 assetId) external view returns (uint256 reentryHurdlePrice) {
        _requireRegistered(assetId);
        reentryHurdlePrice = _reentryHurdle[assetId];
    }

    /**
     * @notice Returns the highest validated price observed for a registered sleeve.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getAllTimeHigh(bytes32 assetId) external view returns (uint256 allTimeHigh) {
        _requireRegistered(assetId);
        allTimeHigh = _allTimeHigh[assetId];
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    function _observeAllTimeHigh(bytes32 assetId, uint256 validatedPrice) internal {
        if (validatedPrice > _allTimeHigh[assetId]) {
            _allTimeHigh[assetId] = validatedPrice;
        }
    }

    function _isDrawdownBreached(uint256 highWaterMark, uint256 validatedPrice) internal pure returns (bool breached) {
        if (highWaterMark == 0) {
            return false;
        }
        uint256 floorPrice = (highWaterMark * (BPS_DENOMINATOR - MAX_DRAWDOWN_BPS)) / BPS_DENOMINATOR;
        breached = validatedPrice <= floorPrice;
    }

    function _calculateDrawdownBps(uint256 peakPrice, uint256 currentPrice) internal pure returns (uint256 drawdownBps) {
        if (currentPrice >= peakPrice || peakPrice == 0) {
            return 0;
        }
        uint256 decline = peakPrice - currentPrice;
        drawdownBps = (decline * BPS_DENOMINATOR) / peakPrice;
    }

    function _requireRegistered(bytes32 assetId) internal view returns (SleeveRecord storage sleeve) {
        sleeve = _sleeves[assetId];
        if (sleeve.assetId == bytes32(0)) {
            revert SleeveNotRegistered();
        }
    }
}
