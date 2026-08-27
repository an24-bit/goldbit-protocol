// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title IRulesEngineV2Recovery
 * @notice Minimal RulesEngineV2 surface required by `RecoveryCoordinatorV2`.
 */
interface IRulesEngineV2Recovery {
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

    function getSleeveRecord(bytes32 assetId) external view returns (SleeveRecord memory sleeve);

    function getReentryHurdlePrice(bytes32 assetId) external view returns (uint256 reentryHurdlePrice);

    function updateRecoveryConditions(bytes32 assetId, RecoveryConditionFlags calldata flags) external;
}

/**
 * @title IOracleManagerV2Recovery
 * @notice Oracle read surface required for recovery assessments.
 */
interface IOracleManagerV2Recovery {
    struct OracleHealthReport {
        bool primaryHealthy;
        bool backupHealthy;
        bool deviationDetected;
        uint256 lastPrimaryUpdate;
        uint256 lastBackupUpdate;
    }

    function getValidatedPrice(bytes32 assetId) external returns (uint256 validatedPrice);

    function getOracleHealth(bytes32 assetId) external view returns (OracleHealthReport memory report);
}

/**
 * @title RecoveryCoordinatorV2
 * @author Goldbit
 * @notice Validates oracle-backed price against the reentry hurdle and writes recovery flags.
 * @dev Matches landing-page / backtest strategy: recovery when validated price clears the hurdle
 *      set at safety exit (all-time high observed for the sleeve). No EMA, volatility, or delay timer.
 */
contract RecoveryCoordinatorV2 {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant DEFAULT_PRICE_TOLERANCE_BPS = 50;
    uint256 public constant MAX_ASSESSMENT_AGE_SECONDS = 1 hours;

    struct AssessmentState {
        uint256 lastAssessmentTimestamp;
    }

    IRulesEngineV2Recovery public immutable rulesEngine;
    IOracleManagerV2Recovery public immutable oracleManager;
    IEmergencyController public immutable emergencyController;

    mapping(bytes32 => AssessmentState) private _assessmentStates;

    error ZeroAddress();
    error ProtocolOperationsPaused();
    error InvalidSleeveState();
    error FutureAssessment();
    error StaleAssessment();
    error PriceToleranceExceeded();
    error OracleDisagreement();
    error PrimaryOracleUnhealthy();
    error ReentryHurdleNotSet();

    event RecoveryCoordinatorDeployed(
        address indexed rulesEngine,
        address indexed oracleManager,
        address indexed emergencyController,
        address coordinator
    );

    event RecoveryAssessmentSubmitted(
        bytes32 indexed assetId,
        uint256 validatedPrice,
        uint256 reentryHurdlePrice,
        bool priceAboveReentryHurdle,
        uint256 assessmentTimestamp
    );

    /**
     * @notice Deploys the recovery coordinator wired to RulesEngineV2 and OracleManagerV2.
     * @param rulesEngine_ Address of `RulesEngineV2`.
     * @param oracleManager_ Address of `OracleManagerV2`.
     * @param emergencyController_ Address of `EmergencyController`.
     */
    constructor(address rulesEngine_, address oracleManager_, address emergencyController_) {
        if (rulesEngine_ == address(0) || oracleManager_ == address(0) || emergencyController_ == address(0)) {
            revert ZeroAddress();
        }

        rulesEngine = IRulesEngineV2Recovery(rulesEngine_);
        oracleManager = IOracleManagerV2Recovery(oracleManager_);
        emergencyController = IEmergencyController(emergencyController_);

        emit RecoveryCoordinatorDeployed(rulesEngine_, oracleManager_, emergencyController_, address(this));
    }

    /**
     * @notice Submits a price assessment for recovery eligibility.
     * @param assetId Canonical asset identifier.
     * @param submittedPrice Price observed off-chain; must match on-chain validated price within tolerance.
     * @param assessmentTimestamp Unix timestamp of the off-chain assessment.
     */
    function submitAssessment(bytes32 assetId, uint256 submittedPrice, uint256 assessmentTimestamp) external {
        _requireOperationsActive();
        _validateAssessmentRequest(assetId, assessmentTimestamp);

        IOracleManagerV2Recovery.OracleHealthReport memory health = oracleManager.getOracleHealth(assetId);
        if (!health.primaryHealthy) {
            revert PrimaryOracleUnhealthy();
        }
        if (health.deviationDetected) {
            revert OracleDisagreement();
        }

        uint256 validatedPrice = oracleManager.getValidatedPrice(assetId);
        if (!_isWithinTolerance(submittedPrice, validatedPrice, DEFAULT_PRICE_TOLERANCE_BPS)) {
            revert PriceToleranceExceeded();
        }

        uint256 reentryHurdle = rulesEngine.getReentryHurdlePrice(assetId);
        if (reentryHurdle == 0) {
            revert ReentryHurdleNotSet();
        }

        bool priceAboveReentryHurdle = validatedPrice > reentryHurdle;
        IRulesEngineV2Recovery.RecoveryConditionFlags memory flags =
            IRulesEngineV2Recovery.RecoveryConditionFlags({priceAboveReentryHurdle: priceAboveReentryHurdle});

        rulesEngine.updateRecoveryConditions(assetId, flags);

        AssessmentState storage state = _assessmentStates[assetId];
        state.lastAssessmentTimestamp = assessmentTimestamp;

        emit RecoveryAssessmentSubmitted(
            assetId,
            validatedPrice,
            reentryHurdle,
            priceAboveReentryHurdle,
            assessmentTimestamp
        );
    }

    function _validateAssessmentRequest(bytes32 assetId, uint256 assessmentTimestamp) internal view {
        IRulesEngineV2Recovery.SleeveRecord memory sleeve = rulesEngine.getSleeveRecord(assetId);
        if (sleeve.currentState != IRulesEngineV2Recovery.SleeveState.RECOVERY_MONITOR) {
            revert InvalidSleeveState();
        }
        if (assessmentTimestamp > block.timestamp) {
            revert FutureAssessment();
        }
        if (block.timestamp > assessmentTimestamp + MAX_ASSESSMENT_AGE_SECONDS) {
            revert StaleAssessment();
        }
    }

    /**
     * @notice Returns the timestamp of the last accepted assessment submission.
     * @param assetId Canonical asset identifier.
     * @return lastAssessmentTimestamp Timestamp of the last accepted assessment (0 if none).
     */
    function getAssessmentState(bytes32 assetId) external view returns (uint256 lastAssessmentTimestamp) {
        lastAssessmentTimestamp = _assessmentStates[assetId].lastAssessmentTimestamp;
    }

    function _requireOperationsActive() internal view {
        if (!emergencyController.isNormal()) {
            revert ProtocolOperationsPaused();
        }
    }

    function _isWithinTolerance(
        uint256 submittedPrice,
        uint256 validatedPrice,
        uint256 toleranceBps
    ) internal pure returns (bool withinTolerance) {
        if (submittedPrice == validatedPrice) {
            return true;
        }

        uint256 midpoint = (submittedPrice + validatedPrice) / 2;
        if (midpoint == 0) {
            return false;
        }

        uint256 delta = submittedPrice > validatedPrice
            ? submittedPrice - validatedPrice
            : validatedPrice - submittedPrice;
        withinTolerance = (delta * BPS_DENOMINATOR) / midpoint <= toleranceBps;
    }
}
