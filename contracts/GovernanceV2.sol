// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";
import {IGovernanceExecutorV2, ProposalAction} from "./interfaces/IGovernanceExecutorV2.sol";

/**
 * @title GovernanceV2
 * @author Goldbit
 * @notice Founder-controlled governance module for Goldbit protocol proposals (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates proposal creation, approval, execution, and timelock updates
 *      when state is not `NORMAL`. `cancelProposal` and proposal views remain available during global pause.
 *
 * Lifecycle (v1 — founder controlled):
 *   PROPOSED → APPROVED → (timelock elapses) → EXECUTED
 */
contract GovernanceV2 is Ownable, ReentrancyGuard {
    uint256 public constant DEFAULT_TIMELOCK_DURATION = 48 hours;

    enum ProposalStatus {
        PROPOSED,
        APPROVED,
        EXECUTED,
        CANCELLED
    }

    struct Proposal {
        uint256 proposalId;
        string title;
        string description;
        uint256 createdAt;
        uint256 approvedAt;
        uint256 executedAt;
        ProposalStatus status;
        address proposer;
        bytes32 actionsHash;
    }

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    /// @notice Immutable governance executor for proposal-bound module actions.
    IGovernanceExecutorV2 public immutable governanceExecutor;

    uint256 public nextProposalId;
    uint256 public timelockDuration;

    mapping(uint256 => Proposal) private _proposals;

    uint256[8] private _multisigReserved;
    uint256[8] private _daoVotingReserved;
    uint256[8] private _snapshotVotingReserved;
    uint256[8] private _governanceTokenReserved;

    uint256[40] private __gap;

    error ProposalNotFound();
    error InvalidProposalTransition();
    error ProposalAlreadyExecuted();
    error ProposalAlreadyCancelled();
    error ProposalNotProposed();
    error ProposalNotApproved();
    error TimelockNotExpired();
    error CannotCancelExecutedProposal();
    error InvalidProposalTitle();
    error InvalidProposalDescription();
    error InvalidTimelockDuration();
    error InvalidProposalActions();
    error ActionsHashMismatch();
    error ExecutorZeroAddress();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);

    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        string title,
        uint256 createdAt
    );

    event ProposalApproved(
        uint256 indexed proposalId,
        address indexed approvedBy,
        uint256 approvedAt,
        uint256 timelockExpiresAt,
        bytes32 actionsHash
    );

    event ProposalActionsBound(uint256 indexed proposalId, bytes32 actionsHash);

    event ProposalExecuted(uint256 indexed proposalId, address indexed executedBy, uint256 executedAt);

    event ProposalCancelled(
        uint256 indexed proposalId,
        address indexed cancelledBy,
        ProposalStatus previousStatus
    );

    event TimelockUpdated(uint256 previousDuration, uint256 newDuration);

    /**
     * @notice Deploys GovernanceV2 with default timelock, executor, and emergency integration.
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     * @param governanceExecutor_ Address of the deployed `GovernanceExecutorV2`.
     */
    constructor(address emergencyController_, address governanceExecutor_) Ownable(msg.sender) {
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        if (governanceExecutor_ == address(0)) {
            revert ExecutorZeroAddress();
        }
        emergencyController = IEmergencyController(emergencyController_);
        governanceExecutor = IGovernanceExecutorV2(governanceExecutor_);
        emit EmergencyControllerLinked(emergencyController_);

        timelockDuration = DEFAULT_TIMELOCK_DURATION;
        nextProposalId = 1;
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
    // Proposal lifecycle (owner only — founder phase)
    // -------------------------------------------------------------------------

    /**
     * @notice Creates a new governance proposal. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function createProposal(string calldata title, string calldata description)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
        returns (uint256 proposalId)
    {
        if (bytes(title).length == 0) {
            revert InvalidProposalTitle();
        }
        if (bytes(description).length == 0) {
            revert InvalidProposalDescription();
        }

        proposalId = nextProposalId;
        nextProposalId += 1;

        _proposals[proposalId] = Proposal({
            proposalId: proposalId,
            title: title,
            description: description,
            createdAt: block.timestamp,
            approvedAt: 0,
            executedAt: 0,
            status: ProposalStatus.PROPOSED,
            proposer: msg.sender,
            actionsHash: bytes32(0)
        });

        emit ProposalCreated(proposalId, msg.sender, title, block.timestamp);
    }

    /**
     * @notice Approves a proposed governance item and starts timelock. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function approveProposal(uint256 proposalId, ProposalAction[] calldata actions)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        Proposal storage proposal = _requireProposal(proposalId);

        if (proposal.status == ProposalStatus.EXECUTED) {
            revert ProposalAlreadyExecuted();
        }
        if (proposal.status == ProposalStatus.CANCELLED) {
            revert ProposalAlreadyCancelled();
        }
        if (proposal.status != ProposalStatus.PROPOSED) {
            revert ProposalNotProposed();
        }
        if (actions.length == 0) {
            revert InvalidProposalActions();
        }

        bytes32 boundHash = keccak256(abi.encode(actions));
        proposal.actionsHash = boundHash;
        proposal.status = ProposalStatus.APPROVED;
        proposal.approvedAt = block.timestamp;

        emit ProposalActionsBound(proposalId, boundHash);
        emit ProposalApproved(
            proposalId,
            msg.sender,
            proposal.approvedAt,
            proposal.approvedAt + timelockDuration,
            boundHash
        );
    }

    /**
     * @notice Executes an approved proposal after timelock expiry. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function executeProposal(uint256 proposalId, ProposalAction[] calldata actions)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        Proposal storage proposal = _requireProposal(proposalId);

        if (proposal.status == ProposalStatus.EXECUTED) {
            revert ProposalAlreadyExecuted();
        }
        if (proposal.status == ProposalStatus.CANCELLED) {
            revert ProposalAlreadyCancelled();
        }
        if (proposal.status != ProposalStatus.APPROVED) {
            revert ProposalNotApproved();
        }

        if (block.timestamp < proposal.approvedAt + timelockDuration) {
            revert TimelockNotExpired();
        }

        if (proposal.actionsHash == bytes32(0)) {
            revert InvalidProposalActions();
        }
        if (keccak256(abi.encode(actions)) != proposal.actionsHash) {
            revert ActionsHashMismatch();
        }

        governanceExecutor.executeProposalActions(proposalId, actions);

        proposal.status = ProposalStatus.EXECUTED;
        proposal.executedAt = block.timestamp;

        emit ProposalExecuted(proposalId, msg.sender, proposal.executedAt);
    }

    /**
     * @notice Cancels a proposal that has not been executed. Owner only.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW` (not gated by `whenOperationsActive`).
     */
    function cancelProposal(uint256 proposalId) external onlyOwner nonReentrant {
        Proposal storage proposal = _requireProposal(proposalId);

        if (proposal.status == ProposalStatus.EXECUTED) {
            revert CannotCancelExecutedProposal();
        }
        if (proposal.status == ProposalStatus.CANCELLED) {
            revert ProposalAlreadyCancelled();
        }

        ProposalStatus previousStatus = proposal.status;
        proposal.status = ProposalStatus.CANCELLED;

        emit ProposalCancelled(proposalId, msg.sender, previousStatus);
    }

    /**
     * @notice Updates the global timelock duration. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setTimelockDuration(uint256 newTimelockDuration)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        if (newTimelockDuration == 0) {
            revert InvalidTimelockDuration();
        }

        uint256 previousDuration = timelockDuration;
        timelockDuration = newTimelockDuration;

        emit TimelockUpdated(previousDuration, newTimelockDuration);
    }

    // -------------------------------------------------------------------------
    // Views (allowed during global pause)
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the full proposal record.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getProposal(uint256 proposalId) external view returns (Proposal memory proposal) {
        proposal = _requireProposal(proposalId);
    }

    /**
     * @notice Returns the current status of a proposal.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getProposalStatus(uint256 proposalId) external view returns (ProposalStatus status) {
        status = _requireProposal(proposalId).status;
    }

    /**
     * @notice Returns whether a proposal exists.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function proposalExists(uint256 proposalId) external view returns (bool exists) {
        exists = _proposals[proposalId].proposalId != 0;
    }

    /**
     * @notice Returns when an approved proposal becomes executable.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getTimelockExpiry(uint256 proposalId) external view returns (uint256 executableAt) {
        Proposal storage proposal = _requireProposal(proposalId);
        if (proposal.approvedAt == 0) {
            return 0;
        }
        executableAt = proposal.approvedAt + timelockDuration;
    }

    /**
     * @notice Returns whether timelock has expired for an approved proposal.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function isTimelockExpired(uint256 proposalId) external view returns (bool expired) {
        Proposal storage proposal = _requireProposal(proposalId);
        if (proposal.status != ProposalStatus.APPROVED) {
            return false;
        }
        expired = block.timestamp >= proposal.approvedAt + timelockDuration;
    }

    /**
     * @notice Returns the actions hash bound at proposal approval.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getProposalActionsHash(uint256 proposalId) external view returns (bytes32 actionsHash) {
        actionsHash = _requireProposal(proposalId).actionsHash;
    }

    function _requireProposal(uint256 proposalId) internal view returns (Proposal storage proposal) {
        proposal = _proposals[proposalId];
        if (proposal.proposalId == 0) {
            revert ProposalNotFound();
        }
    }
}
