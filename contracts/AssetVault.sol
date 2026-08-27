// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AssetVault
 * @author Goldbit
 * @notice NON-CUSTODIAL, STATE-ONLY reference model of the blueprint rebalancing rules.
 *
 *         IMPORTANT — what this contract is and is NOT:
 *         - It records rule STATE only: per-asset high-water marks, a `SafetyExit`
 *           guardrail flag, and multi-layer recovery confirmation timing.
 *         - It DOES NOT hold, receive, transfer, swap, or move ANY tokens or funds.
 *           There is no ERC-20 balance, no `transfer`, no DEX, and no custody here.
 *           The name "Vault" refers to the rule bookkeeping, not asset custody.
 *         - `isExitedToUSDC` is a boolean SIGNAL ("this sleeve should be in cash"),
 *           not evidence that any USDC is held or was moved.
 *
 *         Deployment status: NOT deployed to Sepolia or mainnet. Reference/blueprint
 *         only. Real asset movement, if ever performed, occurs through a regulated
 *         custody/execution partner — see docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md
 *         (Route B). Goldbit Ltd does not hold user or client money.
 *
 * @dev Prices and EMA/volatility inputs are expected from an off-chain oracle pipeline.
 *      Volatility is expressed in basis points (e.g. 1_500 = 15%, max allowed = 2_000 = 20%).
 */
contract AssetVault is Ownable, ReentrancyGuard {
    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Blueprint weight: Gold (PAXG) — 2_500 BPS (25%).
    uint256 public constant GOLD_PAXG_BPS = 2_500;

    /// @notice Blueprint weight: Sovereign Reserves (OUSG / bIB01) — 2_500 BPS (25%).
    uint256 public constant SOVEREIGN_RESERVES_BPS = 2_500;

    /// @notice Blueprint weight: Liquid Reserve (USDC) — 2_500 BPS (25%).
    uint256 public constant LIQUID_RESERVE_USDC_BPS = 2_500;

    /// @notice Blueprint weight: Crypto Bluechips (BTC / ETH) — 1_500 BPS (15%).
    uint256 public constant CRYPTO_BLUECHIPS_BPS = 1_500;

    /// @notice Blueprint weight: Precious Metals (Silver / Platinum) — 1_000 BPS (10%).
    uint256 public constant PRECIOUS_METALS_BPS = 1_000;

    /// @notice Guardrail drawdown trigger: 700 BPS (7% decline from high-water mark).
    uint256 public constant GUARDRAIL_DROP_BPS = 700;

    /// @notice Maximum allowed volatility during recovery validation: 2_000 BPS (20%).
    uint256 public constant MAX_RECOVERY_VOLATILITY_BPS = 2_000;

    /// @notice Required continuous recovery confirmation window: 7 days.
    uint256 public constant RECOVERY_CONFIRMATION_PERIOD = 7 days;

    /// @notice Classification of an asset within the blueprint allocation matrix.
    enum SleeveType {
        GoldPaxg,
        SovereignReserves,
        LiquidReserveUsdc,
        CryptoBluechips,
        PreciousMetals
    }

    /**
     * @notice Real-time guardrail and recovery state for a single asset sleeve.
     * @param highWaterMarkPrice Peak observed price while active (same precision as oracle inputs).
     * @param isExitedToUSDC Rule SIGNAL only — true when the guardrail says this sleeve should be
     *        held in cash. No USDC is held or moved by this contract; it records the flag only.
     * @param recoveryTimestamp Unix timestamp when the 7-day recovery window started (0 if inactive).
     * @param sleeveType Blueprint sleeve category for this asset.
     * @param isRegistered True once the asset has been onboarded by the owner.
     */
    struct AssetSleeveState {
        uint256 highWaterMarkPrice;
        bool isExitedToUSDC;
        uint256 recoveryTimestamp;
        SleeveType sleeveType;
        bool isRegistered;
    }

    /// @notice Per-asset sleeve state keyed by token or price-feed identifier address.
    mapping(address => AssetSleeveState) public assetStates;

    /// @dev Thrown when a required address is zero.
    error ZeroAddress();

    /// @dev Thrown when an asset has not been registered.
    error AssetNotRegistered();

    /// @dev Thrown when an asset is already registered.
    error AssetAlreadyRegistered();

    /// @dev Thrown when an initial high-water mark price is zero.
    error InvalidHighWaterMark();

    /// @dev Thrown when guardrail logic is invoked on an already-exited sleeve.
    error AssetAlreadyExited();

    /// @dev Thrown when recovery validation is invoked on a sleeve that is not exited.
    error AssetNotExited();

    /**
     * @notice Emitted when the owner registers a new asset sleeve.
     * @param asset Asset identifier (e.g. token or oracle feed address).
     * @param sleeveType Blueprint sleeve category.
     * @param initialHighWaterMark Starting high-water mark price.
     */
    event AssetRegistered(
        address indexed asset,
        SleeveType indexed sleeveType,
        uint256 initialHighWaterMark
    );

    /**
     * @notice Emitted when the high-water mark is ratcheted higher while the sleeve is active.
     * @param asset Asset identifier.
     * @param previousMark Prior high-water mark.
     * @param newMark Updated high-water mark.
     * @param currentPrice Observed price that triggered the update.
     */
    event HighWaterMarkUpdated(
        address indexed asset,
        uint256 previousMark,
        uint256 newMark,
        uint256 currentPrice
    );

    /**
     * @notice Emitted when a 7% (or greater) drawdown from the high-water mark triggers an exit.
     * @param asset Asset identifier.
     * @param highWaterMarkPrice High-water mark at time of breach.
     * @param currentPrice Observed price that breached the guardrail.
     * @param drawdownBps Realized drawdown in basis points from the high-water mark.
     */
    event GuardrailEmergencyExit(
        address indexed asset,
        uint256 highWaterMarkPrice,
        uint256 currentPrice,
        uint256 drawdownBps
    );

    /**
     * @notice Emitted when all recovery layers pass and the 7-day confirmation timer starts.
     * @param asset Asset identifier.
     * @param startedAt Timestamp when the confirmation window began.
     * @param completesAt Timestamp when re-entry becomes eligible if conditions remain valid.
     */
    event RecoveryTimerStarted(address indexed asset, uint256 startedAt, uint256 completesAt);

    /**
     * @notice Emitted on each recovery check while the timer is running but not yet complete.
     * @param asset Asset identifier.
     * @param recoveryTimestamp Active recovery timer anchor.
     * @param completesAt Timestamp when re-entry becomes eligible.
     * @param currentPrice Observed price at validation time.
     */
    event RecoveryConfirmationPending(
        address indexed asset,
        uint256 recoveryTimestamp,
        uint256 completesAt,
        uint256 currentPrice
    );

    /**
     * @notice Emitted when one or more recovery layers fail; the confirmation timer is reset.
     * @param asset Asset identifier.
     * @param previousRecoveryTimestamp Prior timer value before reset (0 if none).
     * @param currentPrice Observed price at validation time.
     * @param ema30 Thirty-day exponential moving average input.
     * @param ema90 Ninety-day exponential moving average input.
     * @param volatility Observed volatility in basis points.
     */
    event RecoveryConditionsFailed(
        address indexed asset,
        uint256 previousRecoveryTimestamp,
        uint256 currentPrice,
        uint256 ema30,
        uint256 ema90,
        uint256 volatility
    );

    /**
     * @notice Emitted when the 7-day confirmation window elapses with all rules satisfied.
     * @param asset Asset identifier.
     * @param newHighWaterMark Reset high-water mark set to the re-entry price.
     * @param currentPrice Observed price at re-entry.
     */
    event AssetReentered(address indexed asset, uint256 newHighWaterMark, uint256 currentPrice);

    /**
     * @notice Emitted when the high-water mark is reset after a completed recovery cycle.
     * @param asset Asset identifier.
     * @param newHighWaterMark New high-water mark after recovery.
     */
    event HighWaterMarkReset(address indexed asset, uint256 newHighWaterMark);

    /**
     * @notice Deploys the asset vault. Sleeve assets are registered post-deployment by the owner.
     */
    constructor() Ownable(msg.sender) {}

    /**
     * @notice Registers an asset sleeve with an initial high-water mark. Owner only.
     * @param asset Asset identifier (must not be zero).
     * @param sleeveType Blueprint sleeve category.
     * @param initialHighWaterMark Starting peak price (must be greater than zero).
     */
    function registerAsset(
        address asset,
        SleeveType sleeveType,
        uint256 initialHighWaterMark
    ) external onlyOwner {
        if (asset == address(0)) {
            revert ZeroAddress();
        }
        if (initialHighWaterMark == 0) {
            revert InvalidHighWaterMark();
        }

        AssetSleeveState storage state = assetStates[asset];
        if (state.isRegistered) {
            revert AssetAlreadyRegistered();
        }

        state.highWaterMarkPrice = initialHighWaterMark;
        state.isExitedToUSDC = false;
        state.recoveryTimestamp = 0;
        state.sleeveType = sleeveType;
        state.isRegistered = true;

        emit AssetRegistered(asset, sleeveType, initialHighWaterMark);
    }

    /**
     * @notice Evaluates guardrail drawdown for an active asset sleeve. Callable by anyone.
     * @dev Ratchets the high-water mark upward when `currentPrice` exceeds the stored peak.
     *      If price falls 7% or more below the high-water mark, marks the sleeve as exited to USDC.
     * @param asset Registered asset identifier.
     * @param currentPrice Latest observed price (oracle precision).
     */
    function checkGuardrail(address asset, uint256 currentPrice) external nonReentrant {
        AssetSleeveState storage state = _requireRegistered(asset);

        if (state.isExitedToUSDC) {
            revert AssetAlreadyExited();
        }

        if (currentPrice > state.highWaterMarkPrice) {
            uint256 previousMark = state.highWaterMarkPrice;
            state.highWaterMarkPrice = currentPrice;
            emit HighWaterMarkUpdated(asset, previousMark, currentPrice, currentPrice);
        }

        uint256 highWaterMark = state.highWaterMarkPrice;
        uint256 guardrailFloor = (highWaterMark * (BPS_DENOMINATOR - GUARDRAIL_DROP_BPS)) / BPS_DENOMINATOR;

        if (currentPrice <= guardrailFloor) {
            uint256 drawdownBps = _calculateDrawdownBps(highWaterMark, currentPrice);

            state.isExitedToUSDC = true;
            state.recoveryTimestamp = 0;

            emit GuardrailEmergencyExit(asset, highWaterMark, currentPrice, drawdownBps);
        }
    }

    /**
     * @notice Validates four-layer recovery rules for an exited asset sleeve. Callable by anyone.
     * @dev Layer 1: `currentPrice` > `ema30`. Layer 2: `currentPrice` > `ema90`.
     *      Layer 3: `volatility` < 20% (2_000 BPS). Layer 4: 7-day confirmation timer.
     *      Re-entry and high-water mark reset occur only after the timer completes with all layers passing.
     * @param asset Registered asset identifier.
     * @param currentPrice Latest observed price.
     * @param ema30 Thirty-day exponential moving average.
     * @param ema90 Ninety-day exponential moving average.
     * @param volatility Observed volatility in basis points (must remain below 2_000).
     */
    function validateRecovery(
        address asset,
        uint256 currentPrice,
        uint256 ema30,
        uint256 ema90,
        uint256 volatility
    ) external nonReentrant {
        AssetSleeveState storage state = _requireRegistered(asset);

        if (!state.isExitedToUSDC) {
            revert AssetNotExited();
        }

        bool priceAboveEma30 = currentPrice > ema30;
        bool priceAboveEma90 = currentPrice > ema90;
        bool volatilityAcceptable = volatility < MAX_RECOVERY_VOLATILITY_BPS;

        if (!priceAboveEma30 || !priceAboveEma90 || !volatilityAcceptable) {
            uint256 previousTimer = state.recoveryTimestamp;
            state.recoveryTimestamp = 0;

            emit RecoveryConditionsFailed(asset, previousTimer, currentPrice, ema30, ema90, volatility);
            return;
        }

        if (state.recoveryTimestamp == 0) {
            state.recoveryTimestamp = block.timestamp;
            emit RecoveryTimerStarted(
                asset,
                state.recoveryTimestamp,
                state.recoveryTimestamp + RECOVERY_CONFIRMATION_PERIOD
            );
            return;
        }

        uint256 confirmationDeadline = state.recoveryTimestamp + RECOVERY_CONFIRMATION_PERIOD;

        if (block.timestamp < confirmationDeadline) {
            emit RecoveryConfirmationPending(asset, state.recoveryTimestamp, confirmationDeadline, currentPrice);
            return;
        }

        state.isExitedToUSDC = false;
        state.highWaterMarkPrice = currentPrice;
        state.recoveryTimestamp = 0;

        emit HighWaterMarkReset(asset, currentPrice);
        emit AssetReentered(asset, currentPrice, currentPrice);
    }

    /**
     * @notice Returns the blueprint target weight in BPS for a given sleeve type.
     * @param sleeveType Sleeve category.
     * @return targetBps Target allocation in basis points.
     */
    function getBlueprintWeightBps(SleeveType sleeveType) external pure returns (uint256 targetBps) {
        if (sleeveType == SleeveType.GoldPaxg) {
            return GOLD_PAXG_BPS;
        }
        if (sleeveType == SleeveType.SovereignReserves) {
            return SOVEREIGN_RESERVES_BPS;
        }
        if (sleeveType == SleeveType.LiquidReserveUsdc) {
            return LIQUID_RESERVE_USDC_BPS;
        }
        if (sleeveType == SleeveType.CryptoBluechips) {
            return CRYPTO_BLUECHIPS_BPS;
        }
        return PRECIOUS_METALS_BPS;
    }

    /**
     * @notice Returns whether an asset is eligible for re-entry based on recovery inputs.
     * @param asset Registered asset identifier.
     * @param currentPrice Latest observed price.
     * @param ema30 Thirty-day exponential moving average.
     * @param ema90 Ninety-day exponential moving average.
     * @param volatility Observed volatility in basis points.
     * @return eligibleForReentry True if exited, all layers pass, and the 7-day window has elapsed.
     * @return recoveryCompletesAt Unix timestamp when the confirmation window ends (0 if not started).
     */
    function canReenter(
        address asset,
        uint256 currentPrice,
        uint256 ema30,
        uint256 ema90,
        uint256 volatility
    ) external view returns (bool eligibleForReentry, uint256 recoveryCompletesAt) {
        AssetSleeveState storage state = assetStates[asset];
        if (!state.isRegistered || !state.isExitedToUSDC || state.recoveryTimestamp == 0) {
            return (false, 0);
        }

        bool layersPass = currentPrice > ema30 && currentPrice > ema90 && volatility < MAX_RECOVERY_VOLATILITY_BPS;
        recoveryCompletesAt = state.recoveryTimestamp + RECOVERY_CONFIRMATION_PERIOD;

        eligibleForReentry = layersPass && block.timestamp >= recoveryCompletesAt;
    }

    /**
     * @notice Computes drawdown from a peak price to a current price in basis points.
     * @param peakPrice High-water mark price.
     * @param currentPrice Current observed price.
     * @return drawdownBps Drawdown magnitude in BPS (0 if `currentPrice` >= `peakPrice`).
     */
    function _calculateDrawdownBps(uint256 peakPrice, uint256 currentPrice) private pure returns (uint256 drawdownBps) {
        if (currentPrice >= peakPrice || peakPrice == 0) {
            return 0;
        }
        uint256 decline = peakPrice - currentPrice;
        drawdownBps = (decline * BPS_DENOMINATOR) / peakPrice;
    }

    /**
     * @notice Loads a registered asset sleeve or reverts.
     * @param asset Asset identifier.
     * @return state Storage reference to the asset sleeve state.
     */
    function _requireRegistered(address asset) private view returns (AssetSleeveState storage state) {
        if (asset == address(0)) {
            revert ZeroAddress();
        }
        state = assetStates[asset];
        if (!state.isRegistered) {
            revert AssetNotRegistered();
        }
    }
}
