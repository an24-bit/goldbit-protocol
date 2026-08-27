// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title IOracleManager
 * @notice Minimal read surface required by `RulesEngine` from `OracleManager`.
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
 * @title RulesEngine
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `RulesEngineV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Protocol decision layer for Goldbit asset sleeves.
 * @dev Monitors sleeves using `OracleManager` validated prices and emits decisions for:
 *        - Drawdown detection
 *        - Safety exits
 *        - Recovery eligibility
 *        - Recovery approval
 *      This contract does not execute trades or custody funds.
 *
 * State machine:
 *   ACTIVE → (drawdown) → SAFETY_EXIT → (monitoring start) → RECOVERY_MONITOR → (recovery) → ACTIVE
 */
contract RulesEngine is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Constants
    // -------------------------------------------------------------------------

    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Maximum drawdown from high-water mark before safety exit: 700 BPS (7%).
    uint256 public constant MAX_DRAWDOWN_BPS = 700;

    // -------------------------------------------------------------------------
    // Sleeve lifecycle
    // -------------------------------------------------------------------------

    /// @notice Operational state of a tracked asset sleeve.
    enum SleeveState {
        ACTIVE,
        SAFETY_EXIT,
        RECOVERY_MONITOR
    }

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /**
     * @notice Per-asset sleeve decision state tracked by the rules engine.
     * @param assetId Canonical asset identifier.
     * @param currentState Current sleeve lifecycle state.
     * @param highWaterMark Peak validated price observed while active.
     * @param drawdownTriggeredAt Timestamp when drawdown safety exit was triggered (0 if none).
     * @param recoveryMonitoringStartedAt Timestamp when recovery monitoring began (0 if none).
     */
    struct SleeveRecord {
        bytes32 assetId;
        SleeveState currentState;
        uint256 highWaterMark;
        uint256 drawdownTriggeredAt;
        uint256 recoveryMonitoringStartedAt;
    }

    /**
     * @notice Recovery condition placeholders (populated by future engines; not calculated on-chain yet).
     * @param priceAboveEMA30 Placeholder for EMA-30 rule satisfaction.
     * @param priceAboveEMA90 Placeholder for EMA-90 rule satisfaction.
     * @param volatilityAcceptable Placeholder for volatility rule satisfaction.
     * @param sevenDayConfirmation Placeholder for 7-day confirmation window satisfaction.
     */
    struct RecoveryConditionFlags {
        bool priceAboveEMA30;
        bool priceAboveEMA90;
        bool volatilityAcceptable;
        bool sevenDayConfirmation;
    }

    /// @notice Canonical oracle manager used for validated pricing.
    IOracleManager public immutable oracleManager;

    /// @notice Registered sleeve records keyed by `assetId`.
    mapping(bytes32 => SleeveRecord) private _sleeves;

    /// @notice Recovery condition placeholders keyed by `assetId` (future EMA/volatility engines).
    mapping(bytes32 => RecoveryConditionFlags) private _recoveryConditions;

    // -------------------------------------------------------------------------
    // Future engine storage (reserved — not used in v1)
    // -------------------------------------------------------------------------

    /// @dev Reserved slots for a future on-chain or authorized EMA engine.
    mapping(bytes32 => uint256[8]) private _emaEngineReserved;

    /// @dev Reserved slots for a future volatility engine.
    mapping(bytes32 => uint256[8]) private _volatilityEngineReserved;

    /// @dev Reserved slots for a future analytics engine.
    mapping(bytes32 => uint256[8]) private _analyticsEngineReserved;

    /// @dev Reserved slots for a future monitoring engine.
    mapping(bytes32 => uint256[8]) private _monitoringEngineReserved;

    /// @dev Storage gap for upgradeable proxy implementations.
    uint256[42] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when a required address is zero.
    error ZeroAddress();

    /// @dev Thrown when an asset identifier is zero.
    error InvalidAssetId();

    /// @dev Thrown when an initial high-water mark is zero.
    error InvalidHighWaterMark();

    /// @dev Thrown when a sleeve is not registered in the rules engine.
    error SleeveNotRegistered();

    /// @dev Thrown when a sleeve is already registered.
    error SleeveAlreadyRegistered();

    /// @dev Thrown when an asset is not registered in `OracleManager`.
    error OracleAssetNotRegistered();

    /// @dev Thrown when a state transition requires `ACTIVE` but the sleeve is not active.
    error InvalidStateForOperation();

    /// @dev Thrown when a safety exit is attempted without a confirmed drawdown.
    error DrawdownNotConfirmed();

    /// @dev Thrown when recovery is attempted but placeholder conditions are not met.
    error RecoveryConditionsNotMet();

    /// @dev Thrown when a high-water mark update would not increase the stored peak.
    error NoNewHighWaterMark();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when a sleeve is registered for rules tracking.
     * @param assetId Canonical asset identifier.
     * @param initialHighWaterMark Initial peak price.
     */
    event AssetRegistered(bytes32 indexed assetId, uint256 initialHighWaterMark);

    /**
     * @notice Emitted when the stored high-water mark is ratcheted higher.
     * @param assetId Canonical asset identifier.
     * @param previousMark Prior high-water mark.
     * @param newMark Updated high-water mark.
     * @param validatedPrice Validated price from `OracleManager`.
     */
    event HighWaterMarkUpdated(
        bytes32 indexed assetId,
        uint256 previousMark,
        uint256 newMark,
        uint256 validatedPrice
    );

    /**
     * @notice Emitted when a 7% (or greater) drawdown from the high-water mark is detected.
     * @param assetId Canonical asset identifier.
     * @param highWaterMark High-water mark at detection time.
     * @param validatedPrice Current validated price from `OracleManager`.
     * @param drawdownBps Realized drawdown in basis points.
     */
    event DrawdownDetected(
        bytes32 indexed assetId,
        uint256 highWaterMark,
        uint256 validatedPrice,
        uint256 drawdownBps
    );

    /**
     * @notice Emitted when a sleeve transitions to safety exit state.
     * @param assetId Canonical asset identifier.
     * @param triggeredAt Timestamp of the safety exit decision.
     * @param validatedPrice Validated price at exit decision.
     * @param drawdownBps Drawdown in basis points at exit.
     */
    event SafetyExitTriggered(
        bytes32 indexed assetId,
        uint256 triggeredAt,
        uint256 validatedPrice,
        uint256 drawdownBps
    );

    /**
     * @notice Emitted when a sleeve enters recovery monitoring.
     * @param assetId Canonical asset identifier.
     * @param monitoringStartedAt Timestamp when monitoring started.
     */
    event RecoveryMonitoringStarted(bytes32 indexed assetId, uint256 monitoringStartedAt);

    /**
     * @notice Emitted when all recovery placeholder conditions evaluate to true.
     * @param assetId Canonical asset identifier.
     */
    event RecoveryConditionsMet(bytes32 indexed assetId);

    /**
     * @notice Emitted when a sleeve completes recovery and returns to active state.
     * @param assetId Canonical asset identifier.
     * @param newHighWaterMark Reset high-water mark (current validated price).
     * @param validatedPrice Validated price at recovery approval.
     */
    event RecoveryTriggered(bytes32 indexed assetId, uint256 newHighWaterMark, uint256 validatedPrice);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys the rules engine and wires the canonical oracle manager.
     * @param oracleManagerAddress Address of the deployed `OracleManager` contract.
     */
    constructor(address oracleManagerAddress) Ownable(msg.sender) {
        if (oracleManagerAddress == address(0)) {
            revert ZeroAddress();
        }
        oracleManager = IOracleManager(oracleManagerAddress);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    /**
     * @notice Registers a new asset sleeve for protocol decision tracking. Owner only.
     * @dev Sleeve must already be registered in `OracleManager`. Starts in `ACTIVE` state.
     * @param assetId Canonical asset identifier (must not be zero).
     * @param initialHighWaterMark Initial peak price (must be greater than zero).
     */
    function registerAsset(bytes32 assetId, uint256 initialHighWaterMark) external onlyOwner nonReentrant {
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

        emit AssetRegistered(assetId, initialHighWaterMark);
    }

    // -------------------------------------------------------------------------
    // Decision functions
    // -------------------------------------------------------------------------

    /**
     * @notice Updates the stored high-water mark when a new validated peak is observed.
     * @dev Callable while the sleeve is `ACTIVE`. Reverts if price does not exceed stored peak.
     * @param assetId Canonical asset identifier.
     */
    function updateHighWaterMark(bytes32 assetId) external nonReentrant {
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

        emit HighWaterMarkUpdated(assetId, previousMark, validatedPrice, validatedPrice);
    }

    /**
     * @notice Checks whether the sleeve has breached the 7% drawdown threshold.
     * @dev Uses `OracleManager.getValidatedPrice`. Compares against stored `highWaterMark`.
     * @param assetId Canonical asset identifier.
     * @return isDrawdown True when validated price is at or below the drawdown floor.
     */
    function checkDrawdown(bytes32 assetId) public nonReentrant returns (bool isDrawdown) {
        SleeveRecord storage sleeve = _requireRegistered(assetId);

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        isDrawdown = _isDrawdownBreached(sleeve.highWaterMark, validatedPrice);
    }

    /**
     * @notice Triggers a safety exit decision when drawdown is confirmed.
     * @dev Requires `ACTIVE` state and a confirmed 7% drawdown. Records `drawdownTriggeredAt`.
     * @param assetId Canonical asset identifier.
     */
    function triggerSafetyExit(bytes32 assetId) external nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.ACTIVE) {
            revert InvalidStateForOperation();
        }

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        uint256 highWaterMark = sleeve.highWaterMark;

        if (!_isDrawdownBreached(highWaterMark, validatedPrice)) {
            revert DrawdownNotConfirmed();
        }

        uint256 drawdownBps = _calculateDrawdownBps(highWaterMark, validatedPrice);

        sleeve.currentState = SleeveState.SAFETY_EXIT;
        sleeve.drawdownTriggeredAt = block.timestamp;
        sleeve.recoveryMonitoringStartedAt = 0;

        emit DrawdownDetected(assetId, highWaterMark, validatedPrice, drawdownBps);
        emit SafetyExitTriggered(assetId, block.timestamp, validatedPrice, drawdownBps);
    }

    /**
     * @notice Starts recovery monitoring for a sleeve after safety exit.
     * @dev Requires `SAFETY_EXIT` state. Transitions to `RECOVERY_MONITOR`.
     * @param assetId Canonical asset identifier.
     */
    function startRecoveryMonitoring(bytes32 assetId) external nonReentrant {
        SleeveRecord storage sleeve = _requireRegistered(assetId);
        if (sleeve.currentState != SleeveState.SAFETY_EXIT) {
            revert InvalidStateForOperation();
        }

        sleeve.currentState = SleeveState.RECOVERY_MONITOR;
        sleeve.recoveryMonitoringStartedAt = block.timestamp;

        emit RecoveryMonitoringStarted(assetId, block.timestamp);
    }

    /**
     * @notice Evaluates recovery placeholder conditions (EMA/volatility/confirmation not implemented yet).
     * @dev Returns true only when all placeholder flags in storage are true.
     *      Future EMA, volatility, analytics, and monitoring engines will populate these flags.
     * @param assetId Canonical asset identifier.
     * @return conditionsMet True when all recovery placeholders are satisfied.
     */
    function checkRecoveryConditions(bytes32 assetId) public view returns (bool conditionsMet) {
        _requireRegistered(assetId);

        RecoveryConditionFlags storage flags = _recoveryConditions[assetId];
        conditionsMet = flags.priceAboveEMA30 &&
            flags.priceAboveEMA90 &&
            flags.volatilityAcceptable &&
            flags.sevenDayConfirmation;
    }

    /**
     * @notice Approves recovery and returns a sleeve to active state.
     * @dev Requires `RECOVERY_MONITOR` and `checkRecoveryConditions` to return true.
     *      Resets `highWaterMark` to the current validated price.
     * @param assetId Canonical asset identifier.
     */
    function triggerRecovery(bytes32 assetId) external nonReentrant {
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

        emit RecoveryConditionsMet(assetId);
        emit RecoveryTriggered(assetId, validatedPrice, validatedPrice);
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the full sleeve record for an asset.
     * @param assetId Canonical asset identifier.
     * @return sleeve Stored `SleeveRecord` struct.
     */
    function getSleeveRecord(bytes32 assetId) external view returns (SleeveRecord memory sleeve) {
        sleeve = _requireRegistered(assetId);
    }

    /**
     * @notice Returns recovery placeholder flags for an asset.
     * @param assetId Canonical asset identifier.
     * @return flags Stored `RecoveryConditionFlags` struct.
     */
    function getRecoveryConditionFlags(bytes32 assetId) external view returns (RecoveryConditionFlags memory flags) {
        _requireRegistered(assetId);
        flags = _recoveryConditions[assetId];
    }

    /**
     * @notice Returns whether a sleeve is registered in the rules engine.
     * @param assetId Canonical asset identifier.
     * @return isRegistered True when the sleeve exists.
     */
    function isSleeveRegistered(bytes32 assetId) external view returns (bool isRegistered) {
        isRegistered = _sleeves[assetId].assetId != bytes32(0);
    }

    /**
     * @notice Computes the drawdown floor price for a given high-water mark.
     * @param highWaterMark Peak price.
     * @return floorPrice Price at which 7% drawdown is breached.
     */
    function getDrawdownFloorPrice(uint256 highWaterMark) external pure returns (uint256 floorPrice) {
        floorPrice = (highWaterMark * (BPS_DENOMINATOR - MAX_DRAWDOWN_BPS)) / BPS_DENOMINATOR;
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /**
     * @notice Determines whether validated price breached the 7% drawdown floor.
     * @param highWaterMark Stored peak price.
     * @param validatedPrice Current validated price.
     * @return breached True when `validatedPrice` is at or below the drawdown floor.
     */
    function _isDrawdownBreached(uint256 highWaterMark, uint256 validatedPrice) internal pure returns (bool breached) {
        if (highWaterMark == 0) {
            return false;
        }
        uint256 floorPrice = (highWaterMark * (BPS_DENOMINATOR - MAX_DRAWDOWN_BPS)) / BPS_DENOMINATOR;
        breached = validatedPrice <= floorPrice;
    }

    /**
     * @notice Computes drawdown from peak to current price in basis points.
     * @param peakPrice High-water mark price.
     * @param currentPrice Current validated price.
     * @return drawdownBps Drawdown magnitude in BPS (0 if price is at or above peak).
     */
    function _calculateDrawdownBps(uint256 peakPrice, uint256 currentPrice) internal pure returns (uint256 drawdownBps) {
        if (currentPrice >= peakPrice || peakPrice == 0) {
            return 0;
        }
        uint256 decline = peakPrice - currentPrice;
        drawdownBps = (decline * BPS_DENOMINATOR) / peakPrice;
    }

    /**
     * @notice Loads a registered sleeve or reverts.
     * @param assetId Canonical asset identifier.
     * @return sleeve Storage reference to the sleeve record.
     */
    function _requireRegistered(bytes32 assetId) internal view returns (SleeveRecord storage sleeve) {
        sleeve = _sleeves[assetId];
        if (sleeve.assetId == bytes32(0)) {
            revert SleeveNotRegistered();
        }
    }

    // -------------------------------------------------------------------------
    // Future engine integration — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // Authorized future engines will write recovery placeholders and reserved slots:
    //
    //   function _emaEngineUpdate(bytes32 assetId, uint256 ema30, uint256 ema90) internal;
    //   function _volatilityEngineUpdate(bytes32 assetId, uint256 volatilityBps) internal;
    //   function _analyticsEngineUpdate(bytes32 assetId, bytes calldata payload) internal;
    //   function _monitoringEngineUpdate(bytes32 assetId, bytes calldata payload) internal;
    //
    // EMA and volatility calculations are intentionally NOT performed in this contract.
    //
    // -------------------------------------------------------------------------
}
