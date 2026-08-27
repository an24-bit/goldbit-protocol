// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Governance
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `GovernanceV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Founder-controlled governance module for Goldbit protocol proposals.
 * @dev Manages proposal lifecycle, approvals, timelock enforcement, and execution tracking.
 *      Does not operate treasury, oracles, rewards, allocations, or emergency controls.
 *
 * Lifecycle (v1 — founder controlled):
 *   PROPOSED → APPROVED → (timelock elapses) → EXECUTED
 *
 * Timelock begins at approval (`approvedAt`). Execution is allowed when:
 *   `block.timestamp >= approvedAt + timelockDuration`.
 *
 * Future integrations (not implemented in v1):
 *   - Multisig approvals
 *   - DAO voting
 *   - Snapshot voting
 *   - Governance tokens
 */
contract Governance is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Constants
    // -------------------------------------------------------------------------

    /// @notice Default timelock duration: 48 hours.
    uint256 public constant DEFAULT_TIMELOCK_DURATION = 48 hours;

    // -------------------------------------------------------------------------
    // Proposal lifecycle
    // -------------------------------------------------------------------------

    /// @notice Status of a governance proposal.
    enum ProposalStatus {
        PROPOSED,
        APPROVED,
        EXECUTED,
        CANCELLED
    }

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /**
     * @notice Full governance proposal record.
     * @param proposalId Unique proposal identifier.
     * @param title Short proposal title.
     * @param description Detailed proposal description.
     * @param createdAt Timestamp when the proposal was created.
     * @param approvedAt Timestamp when the proposal was approved (0 if not approved).
     * @param executedAt Timestamp when the proposal was executed (0 if not executed).
     * @param status Current proposal status.
     * @param proposer Address that created the proposal.
     */
    struct Proposal {
        uint256 proposalId;
        string title;
        string description;
        uint256 createdAt;
        uint256 approvedAt;
        uint256 executedAt;
        ProposalStatus status;
        address proposer;
    }

    /// @notice Monotonic proposal identifier counter.
    uint256 public nextProposalId;

    /// @notice Configurable timelock duration between approval and execution.
    uint256 public timelockDuration;

    /// @notice Proposals keyed by `proposalId`.
    mapping(uint256 => Proposal) private _proposals;

    // -------------------------------------------------------------------------
    // Future integration storage (reserved — not used in v1)
    // -------------------------------------------------------------------------

    /// @dev Reserved slots for a future multisig approval module.
    uint256[8] private _multisigReserved;

    /// @dev Reserved slots for a future DAO voting module.
    uint256[8] private _daoVotingReserved;

    /// @dev Reserved slots for a future Snapshot voting integration.
    uint256[8] private _snapshotVotingReserved;

    /// @dev Reserved slots for a future governance token module.
    uint256[8] private _governanceTokenReserved;

    /// @dev Storage gap for upgradeable proxy implementations.
    uint256[40] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when a proposal does not exist.
    error ProposalNotFound();

    /// @dev Thrown when a proposal status transition is invalid.
    error InvalidProposalTransition();

    /// @dev Thrown when a proposal is already executed.
    error ProposalAlreadyExecuted();

    /// @dev Thrown when a proposal is cancelled.
    error ProposalAlreadyCancelled();

    /// @dev Thrown when approving a non-proposed proposal.
    error ProposalNotProposed();

    /// @dev Thrown when executing a proposal that is not approved.
    error ProposalNotApproved();

    /// @dev Thrown when timelock has not elapsed.
    error TimelockNotExpired();

    /// @dev Thrown when cancelling an executed proposal.
    error CannotCancelExecutedProposal();

    /// @dev Thrown when proposal title is empty.
    error InvalidProposalTitle();

    /// @dev Thrown when proposal description is empty.
    error InvalidProposalDescription();

    /// @dev Thrown when timelock duration is zero.
    error InvalidTimelockDuration();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when a new governance proposal is created.
     * @param proposalId Unique proposal identifier.
     * @param proposer Address that created the proposal.
     * @param title Proposal title.
     * @param createdAt Creation timestamp.
     */
    event ProposalCreated(
        uint256 indexed proposalId,
        address indexed proposer,
        string title,
        uint256 createdAt
    );

    /**
     * @notice Emitted when a proposal is approved and enters timelock.
     * @param proposalId Unique proposal identifier.
     * @param approvedBy Address that approved the proposal.
     * @param approvedAt Approval timestamp (timelock anchor).
     * @param timelockExpiresAt Timestamp when execution becomes eligible.
     */
    event ProposalApproved(
        uint256 indexed proposalId,
        address indexed approvedBy,
        uint256 approvedAt,
        uint256 timelockExpiresAt
    );

    /**
     * @notice Emitted when a proposal is executed after timelock expiry.
     * @param proposalId Unique proposal identifier.
     * @param executedBy Address that executed the proposal.
     * @param executedAt Execution timestamp.
     */
    event ProposalExecuted(uint256 indexed proposalId, address indexed executedBy, uint256 executedAt);

    /**
     * @notice Emitted when a proposal is cancelled.
     * @param proposalId Unique proposal identifier.
     * @param cancelledBy Address that cancelled the proposal.
     * @param previousStatus Status before cancellation.
     */
    event ProposalCancelled(
        uint256 indexed proposalId,
        address indexed cancelledBy,
        ProposalStatus previousStatus
    );

    /**
     * @notice Emitted when the global timelock duration is updated.
     * @param previousDuration Prior timelock duration in seconds.
     * @param newDuration New timelock duration in seconds.
     */
    event TimelockUpdated(uint256 previousDuration, uint256 newDuration);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys founder-controlled governance with default 48-hour timelock.
     */
    constructor() Ownable(msg.sender) {
        timelockDuration = DEFAULT_TIMELOCK_DURATION;
        nextProposalId = 1;
    }

    // -------------------------------------------------------------------------
    // Proposal lifecycle (owner only — founder phase)
    // -------------------------------------------------------------------------

    /**
     * @notice Creates a new governance proposal. Owner only.
     * @dev Assigns the next `proposalId` and sets status to `PROPOSED`.
     * @param title Proposal title (must not be empty).
     * @param description Proposal description (must not be empty).
     * @return proposalId Newly created proposal identifier.
     */
    function createProposal(
        string calldata title,
        string calldata description
    ) external onlyOwner nonReentrant returns (uint256 proposalId) {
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
            proposer: msg.sender
        });

        emit ProposalCreated(proposalId, msg.sender, title, block.timestamp);
    }

    /**
     * @notice Approves a proposed governance item and starts timelock. Owner only.
     * @dev Valid transition: `PROPOSED` → `APPROVED`.
     * @param proposalId Proposal identifier.
     */
    function approveProposal(uint256 proposalId) external onlyOwner nonReentrant {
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

        proposal.status = ProposalStatus.APPROVED;
        proposal.approvedAt = block.timestamp;

        emit ProposalApproved(
            proposalId,
            msg.sender,
            proposal.approvedAt,
            proposal.approvedAt + timelockDuration
        );
    }

    /**
     * @notice Executes an approved proposal after timelock expiry. Owner only.
     * @dev Valid transition: `APPROVED` → `EXECUTED`.
     *      Requires `block.timestamp >= approvedAt + timelockDuration`.
     * @param proposalId Proposal identifier.
     */
    function executeProposal(uint256 proposalId) external onlyOwner nonReentrant {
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

        proposal.status = ProposalStatus.EXECUTED;
        proposal.executedAt = block.timestamp;

        emit ProposalExecuted(proposalId, msg.sender, proposal.executedAt);
    }

    /**
     * @notice Cancels a proposal that has not been executed. Owner only.
     * @dev Cannot cancel `EXECUTED` proposals. Valid from `PROPOSED` or `APPROVED`.
     * @param proposalId Proposal identifier.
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
     * @param newTimelockDuration New timelock period in seconds (must be > 0).
     */
    function setTimelockDuration(uint256 newTimelockDuration) external onlyOwner nonReentrant {
        if (newTimelockDuration == 0) {
            revert InvalidTimelockDuration();
        }

        uint256 previousDuration = timelockDuration;
        timelockDuration = newTimelockDuration;

        emit TimelockUpdated(previousDuration, newTimelockDuration);
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the full proposal record.
     * @param proposalId Proposal identifier.
     * @return proposal Stored `Proposal` struct.
     */
    function getProposal(uint256 proposalId) external view returns (Proposal memory proposal) {
        proposal = _requireProposal(proposalId);
    }

    /**
     * @notice Returns the current status of a proposal.
     * @param proposalId Proposal identifier.
     * @return status Current `ProposalStatus`.
     */
    function getProposalStatus(uint256 proposalId) external view returns (ProposalStatus status) {
        status = _requireProposal(proposalId).status;
    }

    /**
     * @notice Returns whether a proposal exists.
     * @param proposalId Proposal identifier.
     * @return exists True when the proposal has been created.
     */
    function proposalExists(uint256 proposalId) external view returns (bool exists) {
        exists = _proposals[proposalId].proposalId != 0;
    }

    /**
     * @notice Returns when an approved proposal becomes executable.
     * @param proposalId Proposal identifier.
     * @return executableAt Unix timestamp when execution is allowed (0 if not approved).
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
     * @param proposalId Proposal identifier.
     * @return expired True when execution timelock has elapsed.
     */
    function isTimelockExpired(uint256 proposalId) external view returns (bool expired) {
        Proposal storage proposal = _requireProposal(proposalId);
        if (proposal.status != ProposalStatus.APPROVED) {
            return false;
        }
        expired = block.timestamp >= proposal.approvedAt + timelockDuration;
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /**
     * @notice Loads an existing proposal or reverts.
     * @param proposalId Proposal identifier.
     * @return proposal Storage reference to the proposal.
     */
    function _requireProposal(uint256 proposalId) internal view returns (Proposal storage proposal) {
        proposal = _proposals[proposalId];
        if (proposal.proposalId == 0) {
            revert ProposalNotFound();
        }
    }

    // -------------------------------------------------------------------------
    // Future integrations — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // Reserved for authorized future modules:
    //
    //   function _multisigApprove(uint256 proposalId, address signer) internal;
    //   function _daoCastVote(uint256 proposalId, address voter, bool support) internal;
    //   function _snapshotSubmitVote(uint256 proposalId, bytes calldata proof) internal;
    //   function _governanceTokenVote(uint256 proposalId, uint256 weight) internal;
    //
    // Multisig, DAO voting, Snapshot voting, and governance tokens are intentionally
    // NOT implemented in this contract.
    //
    // -------------------------------------------------------------------------
}
