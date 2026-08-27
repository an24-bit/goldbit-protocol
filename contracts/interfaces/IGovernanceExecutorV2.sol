// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ProposalAction
 * @notice Typed governance action bound to a proposal via `actionsHash`.
 */
struct ProposalAction {
    uint8 actionType;
    bytes encodedParams;
}

/**
 * @title IGovernanceExecutorV2
 * @notice Execution surface invoked by `GovernanceV2` after timelock expiry.
 */
interface IGovernanceExecutorV2 {
    function executeProposalActions(uint256 proposalId, ProposalAction[] calldata actions) external;
}
