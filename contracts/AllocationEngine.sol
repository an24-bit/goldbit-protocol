// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AllocationEngine
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `AllocationEngineV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Maintains official Goldbit target portfolio allocation percentages.
 * @dev Responsible only for target allocation policy and rebalance planning output.
 *      Does not manage price feeds, drawdown logic, treasury flows, rewards, governance,
 *      custody, or trade execution.
 *
 * Default blueprint (basis points):
 *   - Gold: 2_500 (25%)
 *   - Sovereign Reserves: 2_500 (25%)
 *   - USDC Safety Reserve: 2_500 (25%)
 *   - BTC / ETH: 1_500 (15%)
 *   - Silver / Platinum: 1_000 (10%)
 */
contract AllocationEngine is Ownable, ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Constants
    // -------------------------------------------------------------------------

    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Default target allocation for Gold: 2_500 BPS (25%).
    uint256 public constant DEFAULT_GOLD_BPS = 2_500;

    /// @notice Default target allocation for Sovereign Reserves: 2_500 BPS (25%).
    uint256 public constant DEFAULT_SOVEREIGN_BPS = 2_500;

    /// @notice Default target allocation for USDC Safety Reserve: 2_500 BPS (25%).
    uint256 public constant DEFAULT_USDC_BPS = 2_500;

    /// @notice Default target allocation for BTC / ETH: 1_500 BPS (15%).
    uint256 public constant DEFAULT_CRYPTO_BPS = 1_500;

    /// @notice Default target allocation for Silver / Platinum: 1_000 BPS (10%).
    uint256 public constant DEFAULT_METALS_BPS = 1_000;

    // -------------------------------------------------------------------------
    // Storage (upgrade-friendly layout)
    // -------------------------------------------------------------------------

    /**
     * @notice Official Goldbit target allocation configuration in basis points.
     * @param goldBps Target weight for Gold (PAXG sleeve).
     * @param sovereignBps Target weight for Sovereign Reserves (OUSG / bIB01 sleeve).
     * @param usdcBps Target weight for USDC Safety Reserve sleeve.
     * @param cryptoBps Target weight for BTC / ETH bluechip sleeve.
     * @param metalsBps Target weight for Silver / Platinum sleeve.
     */
    struct AllocationConfig {
        uint256 goldBps;
        uint256 sovereignBps;
        uint256 usdcBps;
        uint256 cryptoBps;
        uint256 metalsBps;
    }

    /**
     * @notice Current portfolio allocation snapshot supplied to rebalance planning.
     * @param goldBps Current Gold sleeve allocation in BPS.
     * @param sovereignBps Current Sovereign sleeve allocation in BPS.
     * @param usdcBps Current USDC sleeve allocation in BPS.
     * @param cryptoBps Current Crypto sleeve allocation in BPS.
     * @param metalsBps Current Metals sleeve allocation in BPS.
     */
    struct CurrentAllocationInput {
        uint256 goldBps;
        uint256 sovereignBps;
        uint256 usdcBps;
        uint256 cryptoBps;
        uint256 metalsBps;
    }

    /**
     * @notice Rebalance instruction deltas relative to target allocations.
     * @dev Positive delta = underweight (increase allocation). Negative delta = overweight (decrease).
     *      Formula: `deltaBps = targetBps - currentBps` per sleeve.
     * @param goldDeltaBps Signed delta for Gold sleeve.
     * @param sovereignDeltaBps Signed delta for Sovereign sleeve.
     * @param usdcDeltaBps Signed delta for USDC sleeve.
     * @param cryptoDeltaBps Signed delta for Crypto sleeve.
     * @param metalsDeltaBps Signed delta for Metals sleeve.
     */
    struct RebalancePlan {
        int256 goldDeltaBps;
        int256 sovereignDeltaBps;
        int256 usdcDeltaBps;
        int256 cryptoDeltaBps;
        int256 metalsDeltaBps;
    }

    /// @notice Active official target allocation configuration.
    AllocationConfig private _targetAllocations;

    // -------------------------------------------------------------------------
    // Future engine storage (reserved — not used in v1)
    // -------------------------------------------------------------------------

    /// @dev Reserved slots for a future `Governance.sol` integration.
    uint256[8] private _governanceEngineReserved;

    /// @dev Reserved slots for a future Portfolio Manager integration.
    uint256[8] private _portfolioManagerReserved;

    /// @dev Reserved slots for a future Analytics Engine integration.
    uint256[8] private _analyticsEngineReserved;

    /// @dev Reserved slots for a future Monitoring Engine integration.
    uint256[8] private _monitoringEngineReserved;

    /// @dev Storage gap for upgradeable proxy implementations.
    uint256[40] private __gap;

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @dev Thrown when any sleeve allocation is zero.
    error ZeroAllocation();

    /// @dev Thrown when total allocation is not exactly 10_000 BPS.
    error InvalidAllocationTotal();

    /// @dev Thrown when total allocation exceeds 10_000 BPS.
    error AllocationTotalAboveMaximum();

    /// @dev Thrown when total allocation is below 10_000 BPS.
    error AllocationTotalBelowMaximum();

    /// @dev Thrown when current allocation input total is not exactly 10_000 BPS.
    error InvalidCurrentAllocationTotal();

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /**
     * @notice Emitted when the official target allocation model is updated.
     * @param previousConfig Prior target allocation configuration.
     * @param newConfig New target allocation configuration.
     * @param totalBps Total BPS of `newConfig` (always 10_000 when valid).
     */
    event AllocationUpdated(
        AllocationConfig previousConfig,
        AllocationConfig newConfig,
        uint256 totalBps
    );

    /**
     * @notice Emitted when a rebalance plan is generated from current vs target allocations.
     * @param requestedBy Address that requested plan generation.
     * @param currentAllocations Input current allocation snapshot.
     * @param targetAllocations Target allocation configuration used.
     * @param plan Signed rebalance deltas per sleeve.
     */
    event RebalancePlanGenerated(
        address indexed requestedBy,
        CurrentAllocationInput currentAllocations,
        AllocationConfig targetAllocations,
        RebalancePlan plan
    );

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Deploys the allocation engine with the official Goldbit default blueprint.
     * @dev Initializes target allocations to 25% / 25% / 25% / 15% / 10%.
     */
    constructor() Ownable(msg.sender) {
        _targetAllocations = AllocationConfig({
            goldBps: DEFAULT_GOLD_BPS,
            sovereignBps: DEFAULT_SOVEREIGN_BPS,
            usdcBps: DEFAULT_USDC_BPS,
            cryptoBps: DEFAULT_CRYPTO_BPS,
            metalsBps: DEFAULT_METALS_BPS
        });
    }

    // -------------------------------------------------------------------------
    // Target allocation reads
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the current official target allocation configuration.
     * @return targets Stored `AllocationConfig` struct.
     */
    function getTargetAllocations() external view returns (AllocationConfig memory targets) {
        targets = _targetAllocations;
    }

    /**
     * @notice Returns the total of the active target allocation model in basis points.
     * @return totalBps Sum of all target sleeve weights (10_000 when valid).
     */
    function getTotalAllocation() external view returns (uint256 totalBps) {
        totalBps = _sumAllocationBps(_targetAllocations);
    }

    /**
     * @notice Confirms whether the active target allocation model sums to exactly 10_000 BPS.
     * @return isValid True when total equals `BPS_DENOMINATOR` and no sleeve is zero.
     */
    function validateAllocationModel() external view returns (bool isValid) {
        isValid = _isValidAllocationConfig(_targetAllocations);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    /**
     * @notice Updates the official target allocation model. Owner only.
     * @dev Rejects zero sleeve weights and any total not equal to 10_000 BPS.
     *      Intended for future governance-driven updates.
     * @param newConfig Proposed target allocation configuration.
     */
    function updateAllocation(AllocationConfig calldata newConfig) external onlyOwner nonReentrant {
        _validateAllocationConfig(newConfig);

        AllocationConfig memory previousConfig = _targetAllocations;
        _targetAllocations = newConfig;

        emit AllocationUpdated(previousConfig, newConfig, BPS_DENOMINATOR);
    }

    // -------------------------------------------------------------------------
    // Rebalance planning (no execution)
    // -------------------------------------------------------------------------

    /**
     * @notice Generates a rebalance plan as signed deltas from target allocations.
     * @dev Does not execute trades or move funds. Only computes:
     *        `deltaBps = targetBps - currentBps` for each sleeve.
     *      Requires `currentAllocations` total to equal 10_000 BPS.
     * @param currentAllocations Current portfolio allocation snapshot in BPS.
     * @return plan Signed rebalance instructions per sleeve.
     */
    function generateRebalancePlan(
        CurrentAllocationInput calldata currentAllocations
    ) external nonReentrant returns (RebalancePlan memory plan) {
        uint256 currentTotal = _sumCurrentAllocationBps(currentAllocations);
        if (currentTotal != BPS_DENOMINATOR) {
            if (currentTotal > BPS_DENOMINATOR) {
                revert AllocationTotalAboveMaximum();
            }
            revert InvalidCurrentAllocationTotal();
        }

        AllocationConfig memory targets = _targetAllocations;

        plan = RebalancePlan({
            goldDeltaBps: int256(targets.goldBps) - int256(currentAllocations.goldBps),
            sovereignDeltaBps: int256(targets.sovereignBps) - int256(currentAllocations.sovereignBps),
            usdcDeltaBps: int256(targets.usdcBps) - int256(currentAllocations.usdcBps),
            cryptoDeltaBps: int256(targets.cryptoBps) - int256(currentAllocations.cryptoBps),
            metalsDeltaBps: int256(targets.metalsBps) - int256(currentAllocations.metalsBps)
        });

        emit RebalancePlanGenerated(msg.sender, currentAllocations, targets, plan);
    }

    // -------------------------------------------------------------------------
    // Validation helpers (external views)
    // -------------------------------------------------------------------------

    /**
     * @notice Validates an arbitrary allocation configuration without mutating storage.
     * @param config Allocation configuration to validate.
     * @return isValid True when all sleeves are non-zero and total equals 10_000 BPS.
     */
    function isValidAllocationConfig(AllocationConfig calldata config) external pure returns (bool isValid) {
        isValid = _isValidAllocationConfig(config);
    }

    /**
     * @notice Returns the sum of a target allocation configuration.
     * @param config Allocation configuration.
     * @return totalBps Sum of sleeve weights.
     */
    function sumAllocationBps(AllocationConfig calldata config) external pure returns (uint256 totalBps) {
        totalBps = _sumAllocationBps(config);
    }

    // -------------------------------------------------------------------------
    // Internal validation
    // -------------------------------------------------------------------------

    /**
     * @notice Validates an allocation configuration and reverts on failure.
     * @param config Allocation configuration to validate.
     */
    function _validateAllocationConfig(AllocationConfig calldata config) internal pure {
        if (
            config.goldBps == 0 ||
            config.sovereignBps == 0 ||
            config.usdcBps == 0 ||
            config.cryptoBps == 0 ||
            config.metalsBps == 0
        ) {
            revert ZeroAllocation();
        }

        uint256 totalBps = _sumAllocationBps(config);

        if (totalBps > BPS_DENOMINATOR) {
            revert AllocationTotalAboveMaximum();
        }
        if (totalBps < BPS_DENOMINATOR) {
            revert AllocationTotalBelowMaximum();
        }
        if (totalBps != BPS_DENOMINATOR) {
            revert InvalidAllocationTotal();
        }
    }

    /**
     * @notice Checks whether an allocation configuration is valid.
     * @param config Allocation configuration.
     * @return isValid True when non-zero sleeves and total equals 10_000 BPS.
     */
    function _isValidAllocationConfig(AllocationConfig memory config) internal pure returns (bool isValid) {
        if (
            config.goldBps == 0 ||
            config.sovereignBps == 0 ||
            config.usdcBps == 0 ||
            config.cryptoBps == 0 ||
            config.metalsBps == 0
        ) {
            return false;
        }

        return _sumAllocationBps(config) == BPS_DENOMINATOR;
    }

    /**
     * @notice Sums target allocation sleeve weights.
     * @param config Target allocation configuration.
     * @return totalBps Combined BPS total.
     */
    function _sumAllocationBps(AllocationConfig memory config) internal pure returns (uint256 totalBps) {
        totalBps = config.goldBps + config.sovereignBps + config.usdcBps + config.cryptoBps + config.metalsBps;
    }

    /**
     * @notice Sums current allocation sleeve weights.
     * @param currentAllocations Current allocation snapshot.
     * @return totalBps Combined BPS total.
     */
    function _sumCurrentAllocationBps(
        CurrentAllocationInput calldata currentAllocations
    ) internal pure returns (uint256 totalBps) {
        totalBps = currentAllocations.goldBps +
            currentAllocations.sovereignBps +
            currentAllocations.usdcBps +
            currentAllocations.cryptoBps +
            currentAllocations.metalsBps;
    }

    // -------------------------------------------------------------------------
    // Future integrations — extension points (not implemented in v1)
    // -------------------------------------------------------------------------
    //
    // Reserved for authorized future modules:
    //
    //   function _governanceApplyAllocationUpdate(AllocationConfig calldata config) internal;
    //   function _portfolioManagerExecutePlan(RebalancePlan calldata plan) internal;
    //   function _analyticsEngineRecordPlan(RebalancePlan calldata plan) internal;
    //   function _monitoringEngineAlertDeviation(RebalancePlan calldata plan) internal;
    //
    // Governance, Portfolio Manager, Analytics Engine, and Monitoring Engine are
    // intentionally NOT implemented in this contract.
    //
    // -------------------------------------------------------------------------
}
