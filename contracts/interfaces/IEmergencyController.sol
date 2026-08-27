// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IEmergencyController
 * @notice Minimal emergency surface required by Goldbit operational modules.
 * @dev See Goldbit Emergency Integration Specification v1.0.
 */
interface IEmergencyController {
    /// @notice Protocol-wide emergency operational state.
    enum EmergencyState {
        NORMAL,
        PAUSED,
        INCIDENT_REVIEW
    }

    /**
     * @notice Returns the current protocol emergency state.
     * @return state Current `EmergencyState`.
     */
    function currentEmergencyState() external view returns (EmergencyState state);

    /**
     * @notice Returns whether the protocol is in `NORMAL` state.
     * @return normalState True when operations are active.
     */
    function isNormal() external view returns (bool normalState);

    /**
     * @notice Returns whether the protocol is emergency-paused.
     * @return pausedState True when state is `PAUSED`.
     */
    function isPaused() external view returns (bool pausedState);

    /**
     * @notice Returns whether the protocol is in incident review.
     * @return inReview True when state is `INCIDENT_REVIEW`.
     */
    function isInIncidentReview() external view returns (bool inReview);

    /**
     * @notice Returns emergency status and last incident metadata.
     * @return state Current emergency state.
     * @return incidentTimestamp Timestamp of the last recorded incident.
     * @return incidentReference External incident reference.
     * @return incidentDescription Human-readable incident description.
     */
    function getEmergencyStatus()
        external
        view
        returns (
            EmergencyState state,
            uint256 incidentTimestamp,
            bytes32 incidentReference,
            string memory incidentDescription
        );
}
