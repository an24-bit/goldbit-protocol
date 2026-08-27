// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title RewardsManager
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `RewardsManagerV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Tracks Goldbit loyalty rewards, vesting windows, and participant claims.
 * @dev Rewards are funded from pre-deposited ecosystem allocations. This contract does
 *      not mint tokens, expand supply, or manage treasury, allocations, governance, or oracles.
 *
 * Blueprint constraints:
 *   - Maximum annual loyalty accrual rate: 500 BPS (5%).
 *   - Maximum reward vesting duration: 5 years.
 *
 * Future integrations (not implemented in v1):
 *   - Staking engine
 *   - Governance rewards
 *   - Ecosystem incentives
 *   - Referral rewards
 */
contract RewardsManager is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // -------------------------------------------------------------------------
    // Constants
    // -------------------------------------------------------------------------

    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Maximum annual loyalty reward rate: 500 BPS (5%).
    uint256 public constant MAX_ANNUAL_RATE_BPS = 500;

    /// @notice Placeholder annual accrual rate used by `calculateRewards` in v1.
    uint256 public constant ANNUAL_RATE_BPS = 500;

    /// @notice Maximum reward vesting duration: 5 years.
    uint256 public constant MAX_REWARD_DURATION = 5 * 365 days;

    /// @notice Seconds in one year for placeholder accrual math (365-day year).
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    // -------------------------------------------------------------------------
    // Reward lifecycle
    // -------------------------------------------------------------------------

    /// @notice Status of a participant reward record.
    enum RewardStatus {
        ACTIVE,
        CLAIMED,
        EXPIRED
    }

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /**
     * @notice Participant loyalty reward record.
     * @param wallet Participant wallet address.
     * @param rewardBalance Current claimable reward balance.
     * @param totalRewardsEarned Cumulative rewards earned (lifetime accounting).
     * @param lastCalculationTimestamp Last accrual calculation timestamp.
     * @param rewardStartTimestamp Vesting start timestamp.
     * @param rewardEndTimestamp Vesting end timestamp (max 5 years from start).
     * @param status Current reward status.
     * @param accrualBasis Principal basis for placeholder accrual calculations.
     */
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

    /// @notice ERC20 reward token funded by ecosystem allocations (e.g. GBIT).
    IERC20 public immutable rewardToken;

    /// @notice Participant records keyed by wallet address.
    mapping(address => Participant) private _participants;

    // -------------------------------------------------------------------------
    // Future integration storage (reserved — not used in v1)
    // -------------------------------------------------------------------------

    /// @dev Reserved slots for a future staking engine integration.
    uint256[8] private _stakingEngineReserved;

    /// @dev Reserved slots for a future governance rewards module.
    uint256[8] private _governanceRewardsReserved;

    /// @dev Reserved slots for a future ecosystem incentives module.
    uint256[8] private _ecosystemIncentivesReserved;

    /// @dev Reserved slots for a future referral rewards module.
    uint256[8] private _referralRewardsReserved;

    /// @dev Storage gap for upgradeable proxy implementations.
    uint256[40] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when a required address is zero.
    error ZeroAddress();

    /// @dev Thrown when a participant is not registered.
    error ParticipantNotRegistered();

    /// @dev Thrown when a participant is already registered.
    error ParticipantAlreadyRegistered();

    /// @dev Thrown when reward timestamps are invalid.
    error InvalidRewardTimestamps();

    /// @dev Thrown when reward duration exceeds the 5-year maximum.
    error RewardDurationExceedsMaximum();

    /// @dev Thrown when a claim is attempted with zero balance.
    error ZeroRewardBalance();

    /// @dev Thrown when a claim is attempted after vesting expiry.
    error ParticipantRewardExpired();

    /// @dev Thrown when a claim is attempted while status is not `ACTIVE`.
    error RewardNotActive();

    /// @dev Thrown when rewards have already been claimed.
    error RewardAlreadyClaimed();

    /// @dev Thrown when the contract has insufficient reward token liquidity.
    error InsufficientRewardFunds();

    /// @dev Thrown when an accrual basis is zero during registration.
    error InvalidAccrualBasis();

    /// @dev Thrown when a balance update would cause underflow.
    error InvalidBalanceUpdate();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when a participant is registered for loyalty rewards.
     * @param wallet Participant wallet address.
     * @param rewardStartTimestamp Vesting start timestamp.
     * @param rewardEndTimestamp Vesting end timestamp.
     * @param accrualBasis Principal basis used for placeholder accrual.
     */
    event ParticipantRegistered(
        address indexed wallet,
        uint256 rewardStartTimestamp,
        uint256 rewardEndTimestamp,
        uint256 accrualBasis
    );

    /**
     * @notice Emitted when pending rewards are calculated (off-chain indexing helper).
     * @param wallet Participant wallet address.
     * @param pendingRewards Pending rewards from placeholder formula.
     * @param calculatedAt Timestamp used for calculation.
     */
    event RewardsCalculated(address indexed wallet, uint256 pendingRewards, uint256 calculatedAt);

    /**
     * @notice Emitted when an owner updates a participant's stored reward balance.
     * @param wallet Participant wallet address.
     * @param previousBalance Prior stored balance.
     * @param newBalance Updated stored balance.
     */
    event RewardBalanceUpdated(address indexed wallet, uint256 previousBalance, uint256 newBalance);

    /**
     * @notice Emitted when a participant claims rewards.
     * @param wallet Participant wallet address.
     * @param amount Claimed token amount.
     * @param claimedAt Claim timestamp.
     */
    event RewardsClaimed(address indexed wallet, uint256 amount, uint256 claimedAt);

    /**
     * @notice Emitted when a participant reward record expires.
     * @param wallet Participant wallet address.
     * @param expiredAt Expiration timestamp.
     */
    event RewardExpired(address indexed wallet, uint256 expiredAt);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys the rewards manager with a pre-existing ERC20 reward token.
     * @dev Token must be funded separately; this contract never mints.
     * @param rewardTokenAddress Address of the funded reward ERC20 (e.g. GBIT).
     */
    constructor(address rewardTokenAddress) Ownable(msg.sender) {
        if (rewardTokenAddress == address(0)) {
            revert ZeroAddress();
        }
        rewardToken = IERC20(rewardTokenAddress);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    /**
     * @notice Registers a participant for loyalty reward tracking. Owner only.
     * @dev Vesting duration must not exceed `MAX_REWARD_DURATION`.
     *      `rewardEndTimestamp` must be greater than `rewardStartTimestamp`.
     * @param wallet Participant wallet (must not be zero).
     * @param rewardStartTimestamp Vesting start timestamp.
     * @param rewardEndTimestamp Vesting end timestamp.
     * @param accrualBasis Principal basis for placeholder accrual (must be > 0).
     */
    function registerParticipant(
        address wallet,
        uint256 rewardStartTimestamp,
        uint256 rewardEndTimestamp,
        uint256 accrualBasis
    ) external onlyOwner nonReentrant {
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
     * @dev Used to apply calculated or externally determined rewards from ecosystem funding.
     * @param wallet Participant wallet address.
     * @param newBalance New claimable reward balance.
     */
    function updateRewardBalance(address wallet, uint256 newBalance) external onlyOwner nonReentrant {
        Participant storage participant = _requireParticipant(wallet);

        if (participant.status == RewardStatus.CLAIMED) {
            revert RewardAlreadyClaimed();
        }
        if (_isExpired(participant)) {
            _expireParticipant(participant);
            revert ParticipantRewardExpired();
        }

        uint256 previousBalance = participant.rewardBalance;
        participant.rewardBalance = newBalance;
        participant.lastCalculationTimestamp = block.timestamp;

        emit RewardBalanceUpdated(wallet, previousBalance, newBalance);
    }

    /**
     * @notice Marks a participant reward record as expired. Owner only.
     * @param wallet Participant wallet address.
     */
    function expireParticipant(address wallet) external onlyOwner nonReentrant {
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
     * @dev Formula (simple, non-compounding placeholder):
     *        `pending = accrualBasis * ANNUAL_RATE_BPS * elapsed / (BPS_DENOMINATOR * SECONDS_PER_YEAR)`
     *      Capped by vesting end timestamp. Does not mutate state.
     * @param wallet Participant wallet address.
     * @return pendingRewards Pending reward amount based on elapsed vesting time.
     */
    function calculateRewards(address wallet) external view returns (uint256 pendingRewards) {
        Participant storage participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            return 0;
        }

        pendingRewards = _calculatePendingRewards(participant);
    }

    /**
     * @notice Emits a `RewardsCalculated` event for off-chain pipelines. Callable by anyone.
     * @param wallet Participant wallet address.
     * @return pendingRewards Pending rewards from placeholder calculation.
     */
    function emitRewardsCalculated(address wallet) external returns (uint256 pendingRewards) {
        Participant storage participant = _requireParticipant(wallet);
        pendingRewards = _calculatePendingRewards(participant);
        emit RewardsCalculated(wallet, pendingRewards, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // Claims
    // -------------------------------------------------------------------------

    /**
     * @notice Allows a participant to claim stored rewards.
     * @dev Transfers `rewardToken` from pre-funded contract balance. No minting.
     *      Marks status as `CLAIMED` after successful transfer.
     * @return claimedAmount Amount of reward tokens transferred.
     */
    function claimRewards() external nonReentrant returns (uint256 claimedAmount) {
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
    // Views
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the current claimable reward balance for a participant.
     * @param wallet Participant wallet address.
     * @return balance Stored claimable reward balance.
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
     * @param wallet Participant wallet address.
     * @return participant Stored `Participant` struct.
     */
    function getParticipant(address wallet) external view returns (Participant memory participant) {
        participant = _requireParticipant(wallet);
    }

    /**
     * @notice Returns whether a wallet is registered.
     * @param wallet Participant wallet address.
     * @return isRegistered True when participant exists.
     */
    function isParticipantRegistered(address wallet) external view returns (bool isRegistered) {
        isRegistered = _participants[wallet].wallet != address(0);
    }

    /**
     * @notice Returns the reward token balance held by this contract.
     * @return poolBalance Available reward liquidity for claims.
     */
    function getRewardPoolBalance() external view returns (uint256 poolBalance) {
        poolBalance = rewardToken.balanceOf(address(this));
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /**
     * @notice Placeholder pending reward calculation (5% annual, linear by elapsed time).
     * @param participant Participant storage reference.
     * @return pendingRewards Non-negative pending rewards.
     */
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

        // Cap annual rate at blueprint maximum (defensive invariant).
        uint256 maxForElapsed = (participant.accrualBasis * MAX_ANNUAL_RATE_BPS * elapsed) /
            (BPS_DENOMINATOR * SECONDS_PER_YEAR);
        if (pendingRewards > maxForElapsed) {
            pendingRewards = maxForElapsed;
        }
    }

    /**
     * @notice Determines whether a participant vesting period has ended.
     * @param participant Participant storage reference.
     * @return expired True when `block.timestamp` is past `rewardEndTimestamp`.
     */
    function _isExpired(Participant storage participant) internal view returns (bool expired) {
        expired = block.timestamp > participant.rewardEndTimestamp;
    }

    /**
     * @notice Marks a participant as expired and emits `RewardExpired`.
     * @param participant Participant storage reference.
     */
    function _expireParticipant(Participant storage participant) internal {
        participant.status = RewardStatus.EXPIRED;
        emit RewardExpired(participant.wallet, block.timestamp);
    }

    /**
     * @notice Loads a registered participant or reverts.
     * @param wallet Participant wallet address.
     * @return participant Storage reference to participant record.
     */
    function _requireParticipant(address wallet) internal view returns (Participant storage participant) {
        participant = _participants[wallet];
        if (participant.wallet == address(0)) {
            revert ParticipantNotRegistered();
        }
    }

    // -------------------------------------------------------------------------
    // Future integrations — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // Reserved for authorized future modules:
    //
    //   function _stakingEngineAccrue(address wallet) internal returns (uint256);
    //   function _governanceRewardsAccrue(address wallet) internal returns (uint256);
    //   function _ecosystemIncentivePayout(address wallet) internal returns (uint256);
    //   function _referralRewardPayout(address wallet, address referrer) internal returns (uint256);
    //
    // Staking engine, governance rewards, ecosystem incentives, and referral rewards are
    // intentionally NOT implemented in this contract.
    //
    // -------------------------------------------------------------------------
}
