// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title RewardsManagerV2
 * @author Goldbit
 * @notice Tracks Goldbit loyalty rewards, vesting windows, and participant claims (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates registration, balance updates, claims, and calculation emits
 *      when state is not `NORMAL`. Monitoring views remain available during global pause.
 */
contract RewardsManagerV2 is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_ANNUAL_RATE_BPS = 500;
    uint256 public constant ANNUAL_RATE_BPS = 500;
    uint256 public constant MAX_REWARD_DURATION = 5 * 365 days;
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    enum RewardStatus {
        ACTIVE,
        CLAIMED,
        EXPIRED
    }

    struct Participant {
        address wallet;
        uint256 rewardBalance;
        uint256 totalRewardsEarned;
        uint256 lastCalculationTimestamp;
        uint256 rewardStartTimestamp;
        uint256 rewardEndTimestamp;
        RewardStatus status;
        uint256 accrualBasis;
    }

    IERC20 public immutable rewardToken;

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    mapping(address => Participant) private _participants;

    uint256[8] private _stakingEngineReserved;
    uint256[8] private _governanceRewardsReserved;
    uint256[8] private _ecosystemIncentivesReserved;
    uint256[8] private _referralRewardsReserved;

    uint256[40] private __gap;

    error ZeroAddress();
    error ParticipantNotRegistered();
    error ParticipantAlreadyRegistered();
    error InvalidRewardTimestamps();
    error RewardDurationExceedsMaximum();
    error ZeroRewardBalance();
    error ParticipantRewardExpired();
    error RewardNotActive();
    error RewardAlreadyClaimed();
    error InsufficientRewardFunds();
    error InvalidAccrualBasis();
    error InvalidBalanceUpdate();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);

    event ParticipantRegistered(
        address indexed wallet,
        uint256 rewardStartTimestamp,
        uint256 rewardEndTimestamp,
        uint256 accrualBasis
    );

    event RewardsCalculated(address indexed wallet, uint256 pendingRewards, uint256 calculatedAt);

    event RewardBalanceUpdated(address indexed wallet, uint256 previousBalance, uint256 newBalance);

    event RewardsClaimed(address indexed wallet, uint256 amount, uint256 claimedAt);

    event RewardExpired(address indexed wallet, uint256 expiredAt);

    /**
     * @notice Deploys RewardsManagerV2 with reward token and emergency integration.
     * @param rewardTokenAddress Address of the funded reward ERC20 (e.g. GBIT).
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     */
    constructor(address rewardTokenAddress, address emergencyController_) Ownable(msg.sender) {
        if (rewardTokenAddress == address(0)) {
            revert ZeroAddress();
        }
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        rewardToken = IERC20(rewardTokenAddress);
        emergencyController = IEmergencyController(emergencyController_);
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
     * @notice Registers a participant for loyalty reward tracking. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function registerParticipant(
        address wallet,
        uint256 rewardStartTimestamp,
        uint256 rewardEndTimestamp,
        uint256 accrualBasis
    ) external onlyOwner whenOperationsActive nonReentrant {
        if (wallet == address(0)) {
            revert ZeroAddress();
        }
        if (accrualBasis == 0) {
            revert InvalidAccrualBasis();
        }
        if (_participants[wallet].wallet != address(0)) {
            revert ParticipantAlreadyRegistered();
        }
        if (rewardEndTimestamp <= rewardStartTimestamp) {
            revert InvalidRewardTimestamps();
        }
        if (rewardEndTimestamp - rewardStartTimestamp > MAX_REWARD_DURATION) {
            revert RewardDurationExceedsMaximum();
        }
        if (rewardEndTimestamp < block.timestamp) {
            revert InvalidRewardTimestamps();
        }

        _participants[wallet] = Participant({
            wallet: wallet,
            rewardBalance: 0,
            totalRewardsEarned: 0,
            lastCalculationTimestamp: rewardStartTimestamp,
            rewardStartTimestamp: rewardStartTimestamp,
            rewardEndTimestamp: rewardEndTimestamp,
            status: RewardStatus.ACTIVE,
            accrualBasis: accrualBasis
        });

        emit ParticipantRegistered(wallet, rewardStartTimestamp, rewardEndTimestamp, accrualBasis);
    }

    /**
     * @notice Updates a participant's stored reward balance. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function updateRewardBalance(address wallet, uint256 newBalance)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
        Participant storage participant = _requireParticipant(wallet);

        if (participant.status == RewardStatus.CLAIMED) {
            revert RewardAlreadyClaimed();
        }
        if (_isExpired(participant)) {
            _expireParticipant(participant);
            revert ParticipantRewardExpired();
        }

        uint256 previousBalance = participant.rewardBalance;
        uint256 maxBalance = _maxAccruableBalance(participant);
        if (newBalance > maxBalance) {
            revert InvalidBalanceUpdate();
        }
        if (newBalance > previousBalance) {
            uint256 maxIncrease = _calculatePendingRewards(participant);
            if (newBalance - previousBalance > maxIncrease) {
                revert InvalidBalanceUpdate();
            }
        }

        participant.rewardBalance = newBalance;
        participant.lastCalculationTimestamp = block.timestamp;

        emit RewardBalanceUpdated(wallet, previousBalance, newBalance);
    }

    /**
     * @notice Marks a participant reward record as expired. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function expireParticipant(address wallet) external onlyOwner whenOperationsActive nonReentrant {
        Participant storage participant = _requireParticipant(wallet);
        if (participant.status == RewardStatus.CLAIMED) {
            revert RewardAlreadyClaimed();
        }
        if (participant.status == RewardStatus.EXPIRED) {
            revert ParticipantRewardExpired();
        }
        _expireParticipant(participant);
    }

    // -------------------------------------------------------------------------
    // Reward calculations
    // -------------------------------------------------------------------------

    /**
     * @notice Calculates pending loyalty rewards using placeholder v1 logic.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW` (view-only monitoring).
     */
    function calculateRewards(address wallet) external view returns (uint256 pendingRewards) {
        Participant storage participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            return 0;
        }

        pendingRewards = _calculatePendingRewards(participant);
    }

    /**
     * @notice Emits a `RewardsCalculated` event for off-chain pipelines.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function emitRewardsCalculated(address wallet)
        external
        whenOperationsActive
        returns (uint256 pendingRewards)
    {
        Participant storage participant = _requireParticipant(wallet);
        pendingRewards = _calculatePendingRewards(participant);
        emit RewardsCalculated(wallet, pendingRewards, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // Claims
    // -------------------------------------------------------------------------

    /**
     * @notice Allows a participant to claim stored rewards.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function claimRewards() external whenOperationsActive nonReentrant returns (uint256 claimedAmount) {
        Participant storage participant = _requireParticipant(msg.sender);

        if (participant.status == RewardStatus.CLAIMED) {
            revert RewardAlreadyClaimed();
        }
        if (participant.status == RewardStatus.EXPIRED) {
            revert ParticipantRewardExpired();
        }
        if (_isExpired(participant)) {
            _expireParticipant(participant);
            revert ParticipantRewardExpired();
        }
        if (participant.status != RewardStatus.ACTIVE) {
            revert RewardNotActive();
        }

        claimedAmount = participant.rewardBalance;
        if (claimedAmount == 0) {
            revert ZeroRewardBalance();
        }

        if (rewardToken.balanceOf(address(this)) < claimedAmount) {
            revert InsufficientRewardFunds();
        }

        participant.rewardBalance = 0;
        participant.totalRewardsEarned += claimedAmount;
        participant.status = RewardStatus.CLAIMED;
        participant.lastCalculationTimestamp = block.timestamp;

        rewardToken.safeTransfer(msg.sender, claimedAmount);

        emit RewardsClaimed(msg.sender, claimedAmount, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // Views (allowed during global pause)
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the current claimable reward balance for a participant.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getRewardBalance(address wallet) external view returns (uint256 balance) {
        Participant storage participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            return 0;
        }
        balance = participant.rewardBalance;
    }

    /**
     * @notice Returns the full participant reward record.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getParticipant(address wallet) external view returns (Participant memory participant) {
        participant = _requireParticipant(wallet);
    }

    /**
     * @notice Returns whether a wallet is registered.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function isParticipantRegistered(address wallet) external view returns (bool isRegistered) {
        isRegistered = _participants[wallet].wallet != address(0);
    }

    /**
     * @notice Returns the reward token balance held by this contract.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getRewardPoolBalance() external view returns (uint256 poolBalance) {
        poolBalance = rewardToken.balanceOf(address(this));
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the maximum balance accrual allows at the current timestamp.
     * @dev Caps owner balance updates to the 5% annual rate over elapsed vesting time.
     */
    function maxAccruableBalance(address wallet) external view returns (uint256 maxBalance) {
        Participant storage participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            return 0;
        }
        maxBalance = _maxAccruableBalance(participant);
    }

    function _maxAccruableBalance(Participant storage participant) internal view returns (uint256 maxBalance) {
        if (block.timestamp < participant.rewardStartTimestamp) {
            return 0;
        }

        uint256 calculationEnd = block.timestamp;
        if (calculationEnd > participant.rewardEndTimestamp) {
            calculationEnd = participant.rewardEndTimestamp;
        }

        uint256 elapsed = calculationEnd - participant.rewardStartTimestamp;
        maxBalance = (participant.accrualBasis * MAX_ANNUAL_RATE_BPS * elapsed)
            / (BPS_DENOMINATOR * SECONDS_PER_YEAR);
    }

    function _calculatePendingRewards(Participant storage participant) internal view returns (uint256 pendingRewards) {
        if (participant.status != RewardStatus.ACTIVE) {
            return 0;
        }

        if (_isExpired(participant)) {
            return 0;
        }

        if (block.timestamp < participant.rewardStartTimestamp) {
            return 0;
        }

        uint256 calculationEnd = block.timestamp;
        if (calculationEnd > participant.rewardEndTimestamp) {
            calculationEnd = participant.rewardEndTimestamp;
        }

        uint256 elapsed = calculationEnd - participant.lastCalculationTimestamp;
        if (elapsed == 0) {
            return 0;
        }

        pendingRewards =
            (participant.accrualBasis * ANNUAL_RATE_BPS * elapsed) /
            (BPS_DENOMINATOR * SECONDS_PER_YEAR);

        uint256 maxForElapsed = (participant.accrualBasis * MAX_ANNUAL_RATE_BPS * elapsed) /
            (BPS_DENOMINATOR * SECONDS_PER_YEAR);
        if (pendingRewards > maxForElapsed) {
            pendingRewards = maxForElapsed;
        }
    }

    function _isExpired(Participant storage participant) internal view returns (bool expired) {
        expired = block.timestamp > participant.rewardEndTimestamp;
    }

    function _expireParticipant(Participant storage participant) internal {
        participant.status = RewardStatus.EXPIRED;
        emit RewardExpired(participant.wallet, block.timestamp);
    }

    function _requireParticipant(address wallet) internal view returns (Participant storage participant) {
        participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            revert ParticipantNotRegistered();
        }
    }
}
