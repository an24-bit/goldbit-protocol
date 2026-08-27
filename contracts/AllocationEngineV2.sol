// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title AllocationEngineV2
 * @author Goldbit
 * @notice Maintains official Goldbit target portfolio allocation percentages (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates allocation updates and rebalance plan emission
 *      when state is not `NORMAL`. Target allocation views remain available during global pause.
 */
contract AllocationEngineV2 is Ownable, ReentrancyGuard {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant DEFAULT_GOLD_BPS = 2_500;
    uint256 public constant DEFAULT_SOVEREIGN_BPS = 2_500;
    uint256 public constant DEFAULT_USDC_BPS = 2_500;
    uint256 public constant DEFAULT_CRYPTO_BPS = 1_500;
    uint256 public constant DEFAULT_METALS_BPS = 1_000;

    struct AllocationConfig {
        uint256 goldBps;
        uint256 sovereignBps;
        uint256 usdcBps;
        uint256 cryptoBps;
        uint256 metalsBps;
    }

    struct CurrentAllocationInput {
        uint256 goldBps;
        uint256 sovereignBps;
        uint256 usdcBps;
        uint256 cryptoBps;
        uint256 metalsBps;
    }

    struct RebalancePlan {
        int256 goldDeltaBps;
        int256 sovereignDeltaBps;
        int256 usdcDeltaBps;
        int256 cryptoDeltaBps;
        int256 metalsDeltaBps;
    }

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    AllocationConfig private _targetAllocations;

    uint256[8] private _governanceEngineReserved;
    uint256[8] private _portfolioManagerReserved;
    uint256[8] private _analyticsEngineReserved;
    uint256[8] private _monitoringEngineReserved;

    uint256[40] private __gap;

    error ZeroAllocation();
    error InvalidAllocationTotal();
    error AllocationTotalAboveMaximum();
    error AllocationTotalBelowMaximum();
    error InvalidCurrentAllocationTotal();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);

    event AllocationUpdated(
        AllocationConfig previousConfig,
        AllocationConfig newConfig,
        uint256 totalBps
    );

    event RebalancePlanGenerated(
        address indexed requestedBy,
        CurrentAllocationInput currentAllocations,
        AllocationConfig targetAllocations,
        RebalancePlan plan
    );

    /**
     * @notice Deploys AllocationEngineV2 with default blueprint and emergency integration.
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     */
    constructor(address emergencyController_) Ownable(msg.sender) {
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        emergencyController = IEmergencyController(emergencyController_);
        emit EmergencyControllerLinked(emergencyController_);

        _targetAllocations = AllocationConfig({
            goldBps: DEFAULT_GOLD_BPS,
            sovereignBps: DEFAULT_SOVEREIGN_BPS,
            usdcBps: DEFAULT_USDC_BPS,
            cryptoBps: DEFAULT_CRYPTO_BPS,
            metalsBps: DEFAULT_METALS_BPS
        });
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
    // Target allocation reads (allowed during global pause)
    // -------------------------------------------------------------------------

    /**
     * @notice Returns the current official target allocation configuration.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getTargetAllocations() external view returns (AllocationConfig memory targets) {
        targets = _targetAllocations;
    }

    /**
     * @notice Returns the total of the active target allocation model in basis points.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function getTotalAllocation() external view returns (uint256 totalBps) {
        totalBps = _sumAllocationBps(_targetAllocations);
    }

    /**
     * @notice Confirms whether the active target allocation model sums to exactly 10_000 BPS.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function validateAllocationModel() external view returns (bool isValid) {
        isValid = _isValidAllocationConfig(_targetAllocations);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    /**
     * @notice Updates the official target allocation model. Owner only.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function updateAllocation(AllocationConfig calldata newConfig)
        external
        onlyOwner
        whenOperationsActive
        nonReentrant
    {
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
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function generateRebalancePlan(CurrentAllocationInput calldata currentAllocations)
        external
        whenOperationsActive
        nonReentrant
        returns (RebalancePlan memory plan)
    {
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
    // Validation helpers (allowed during global pause)
    // -------------------------------------------------------------------------

    /**
     * @notice Validates an arbitrary allocation configuration without mutating storage.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function isValidAllocationConfig(AllocationConfig calldata config) external pure returns (bool isValid) {
        isValid = _isValidAllocationConfig(config);
    }

    /**
     * @notice Returns the sum of a target allocation configuration.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    function sumAllocationBps(AllocationConfig calldata config) external pure returns (uint256 totalBps) {
        totalBps = _sumAllocationBps(config);
    }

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

    function _sumAllocationBps(AllocationConfig memory config) internal pure returns (uint256 totalBps) {
        totalBps = config.goldBps + config.sovereignBps + config.usdcBps + config.cryptoBps + config.metalsBps;
    }

    function _sumCurrentAllocationBps(
        CurrentAllocationInput calldata currentAllocations
    ) internal pure returns (uint256 totalBps) {
        totalBps = currentAllocations.goldBps +
            currentAllocations.sovereignBps +
            currentAllocations.usdcBps +
            currentAllocations.cryptoBps +
            currentAllocations.metalsBps;
    }
}
