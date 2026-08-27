// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title EmergencyController
 * @author Goldbit
 * @notice Protocol-wide emergency protection and incident lifecycle management for Goldbit.
 * @dev Provides emergency pause, incident review, operational resume, and status reporting.
 *      Does not manage treasury, allocations, rewards, governance, or oracle prices.
 *
 * State machine:
 *   NORMAL → (activatePause) → PAUSED → (startIncidentReview) → INCIDENT_REVIEW → (resumeOperations) → NORMAL
 */
contract EmergencyController is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Emergency lifecycle
    // -------------------------------------------------------------------------

    /// @notice Protocol-wide emergency operational state.
    enum EmergencyState {
        NORMAL,
        PAUSED,
        INCIDENT_REVIEW
    }

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /// @notice Current protocol emergency state.
    EmergencyState public currentEmergencyState;

    /// @notice Unix timestamp of the most recent recorded incident.
    uint256 public lastIncidentTimestamp;

    /// @notice External reference identifier for the most recent incident (e.g. ticket, hash).
    bytes32 public lastIncidentReference;

    /// @notice Human-readable description of the most recent incident.
    string public lastIncidentDescription;

    // -------------------------------------------------------------------------
    // Future integration storage (reserved — not used in v1)
    // -------------------------------------------------------------------------

    /// @dev Reserved slots for a future `Governance.sol` integration.
    uint256[8] private _governanceReserved;

    /// @dev Reserved slots for a future multisig control module.
    uint256[8] private _multisigReserved;

    /// @dev Reserved slots for a future monitoring system integration.
    uint256[8] private _monitoringReserved;

    /// @dev Reserved slots for a future automated alerting integration.
    uint256[8] private _alertingReserved;

    /// @dev Storage gap for upgradeable proxy implementations.
    uint256[44] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when an emergency state transition is not permitted.
    error InvalidEmergencyTransition();

    /// @dev Thrown when `activatePause` is called while the protocol is not `NORMAL`.
    error EmergencyAlreadyPaused();

    /// @dev Thrown when `startIncidentReview` is called while not in `PAUSED` state.
    error IncidentReviewNotAllowed();

    /// @dev Thrown when `resumeOperations` is called while not in `INCIDENT_REVIEW` state.
    error ResumeNotAllowed();

    /// @dev Thrown when an incident reference is zero.
    error InvalidIncidentReference();

    /// @dev Thrown when an incident description is empty.
    error InvalidIncidentDescription();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when the protocol emergency pause is activated.
     * @param activatedBy Address that activated the pause (`msg.sender`).
     * @param incidentTimestamp Timestamp when the incident was recorded.
     * @param incidentReference External incident reference identifier.
     * @param incidentDescription Human-readable incident description.
     */
    event EmergencyPauseActivated(
        address indexed activatedBy,
        uint256 incidentTimestamp,
        bytes32 indexed incidentReference,
        string incidentDescription
    );

    /**
     * @notice Emitted when incident review begins after a pause.
     * @param startedBy Address that started incident review (`msg.sender`).
     * @param incidentTimestamp Timestamp of the recorded incident under review.
     * @param incidentReference External incident reference identifier.
     */
    event IncidentReviewStarted(
        address indexed startedBy,
        uint256 incidentTimestamp,
        bytes32 indexed incidentReference
    );

    /**
     * @notice Emitted when protocol operations resume after incident review.
     * @param resumedBy Address that resumed operations (`msg.sender`).
     * @param previousIncidentTimestamp Timestamp of the cleared incident record.
     * @param previousIncidentReference External reference of the cleared incident.
     */
    event OperationsResumed(
        address indexed resumedBy,
        uint256 previousIncidentTimestamp,
        bytes32 indexed previousIncidentReference
    );

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys the emergency controller in `NORMAL` state.
     */
    constructor() Ownable(msg.sender) {
        currentEmergencyState = EmergencyState.NORMAL;
    }

    // -------------------------------------------------------------------------
    // Emergency controls (owner only)
    // -------------------------------------------------------------------------

    /**
     * @notice Activates protocol-wide emergency pause. Owner only.
     * @dev Valid transition: `NORMAL` → `PAUSED`.
     *      Records incident metadata and timestamp for audit trail.
     * @param incidentReference External incident reference (must not be zero).
     * @param incidentDescription Human-readable incident summary (must not be empty).
     */
    function activatePause(
        bytes32 incidentReference,
        string calldata incidentDescription
    ) external onlyOwner nonReentrant {
        if (currentEmergencyState != EmergencyState.NORMAL) {
            if (currentEmergencyState == EmergencyState.PAUSED) {
                revert EmergencyAlreadyPaused();
            }
            revert InvalidEmergencyTransition();
        }

        if (incidentReference == bytes32(0)) {
            revert InvalidIncidentReference();
        }
        if (bytes(incidentDescription).length == 0) {
            revert InvalidIncidentDescription();
        }

        currentEmergencyState = EmergencyState.PAUSED;
        lastIncidentTimestamp = block.timestamp;
        lastIncidentReference = incidentReference;
        lastIncidentDescription = incidentDescription;

        emit EmergencyPauseActivated(msg.sender, lastIncidentTimestamp, incidentReference, incidentDescription);
    }

    /**
     * @notice Begins formal incident review after an emergency pause. Owner only.
     * @dev Valid transition: `PAUSED` → `INCIDENT_REVIEW`.
     */
    function startIncidentReview() external onlyOwner nonReentrant {
        if (currentEmergencyState != EmergencyState.PAUSED) {
            if (currentEmergencyState == EmergencyState.INCIDENT_REVIEW) {
                revert IncidentReviewNotAllowed();
            }
            revert InvalidEmergencyTransition();
        }

        currentEmergencyState = EmergencyState.INCIDENT_REVIEW;

        emit IncidentReviewStarted(msg.sender, lastIncidentTimestamp, lastIncidentReference);
    }

    /**
     * @notice Resumes normal protocol operations after incident review. Owner only.
     * @dev Valid transition: `INCIDENT_REVIEW` → `NORMAL`.
     *      Preserves last incident metadata for audit history.
     */
    function resumeOperations() external onlyOwner nonReentrant {
        if (currentEmergencyState != EmergencyState.INCIDENT_REVIEW) {
            if (currentEmergencyState == EmergencyState.NORMAL) {
                revert ResumeNotAllowed();
            }
            revert InvalidEmergencyTransition();
        }

        uint256 clearedTimestamp = lastIncidentTimestamp;
        bytes32 clearedReference = lastIncidentReference;

        currentEmergencyState = EmergencyState.NORMAL;

        emit OperationsResumed(msg.sender, clearedTimestamp, clearedReference);
    }

    // -------------------------------------------------------------------------
    // Status reporting
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the current emergency status and last incident metadata.
     * @return state Current `EmergencyState`.
     * @return incidentTimestamp Timestamp of the last recorded incident.
     * @return incidentReference External reference of the last incident.
     * @return incidentDescription Description of the last incident.
     */
    function getEmergencyStatus()
        external
        view
        returns (
            EmergencyState state,
            uint256 incidentTimestamp,
            bytes32 incidentReference,
            string memory incidentDescription
        )
    {
        state = currentEmergencyState;
        incidentTimestamp = lastIncidentTimestamp;
        incidentReference = lastIncidentReference;
        incidentDescription = lastIncidentDescription;
    }

    /**
     * @notice Returns whether the protocol is currently in `NORMAL` state.
     * @return normalState True when `currentEmergencyState` is `NORMAL`.
     */
    function isNormal() external view returns (bool normalState) {
        normalState = currentEmergencyState == EmergencyState.NORMAL;
    }

    /**
     * @notice Returns whether the protocol is currently emergency-paused.
     * @return pausedState True when `currentEmergencyState` is `PAUSED`.
     */
    function isPaused() external view returns (bool pausedState) {
        pausedState = currentEmergencyState == EmergencyState.PAUSED;
    }

    /**
     * @notice Returns whether the protocol is in incident review.
     * @return inReview True when `currentEmergencyState` is `INCIDENT_REVIEW`.
     */
    function isInIncidentReview() external view returns (bool inReview) {
        inReview = currentEmergencyState == EmergencyState.INCIDENT_REVIEW;
    }

    // -------------------------------------------------------------------------
    // Future integrations — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // Reserved for authorized future modules:
    //
    //   function _governanceActivatePause(bytes32 ref, string calldata desc) internal;
    //   function _multisigConfirmPause(bytes32 ref) internal;
    //   function _monitoringReportIncident(bytes32 ref) internal;
    //   function _alertingBroadcastPause(EmergencyState state) internal;
    //
    // Governance.sol, multisig controls, monitoring, and automated alerting are
    // intentionally NOT implemented in this contract.
    //
    // -------------------------------------------------------------------------
}
