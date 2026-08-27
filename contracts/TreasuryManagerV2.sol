// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";

/**
 * @title TreasuryManagerV2
 * @author Goldbit
 * @notice Routes collected platform revenue to five operational wallets using fixed BPS splits (emergency-enabled).
 * @dev Implements Goldbit Emergency Integration Specification v1.0.
 *      Immutable `emergencyController` gates fee distribution and wallet updates when state is not `NORMAL`.
 *      `receive()` and wallet/BPS getters remain available during global pause.
 */
contract TreasuryManagerV2 is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant OPERATIONS_BPS = 4_000;
    uint256 public constant DEVELOPMENT_BPS = 2_500;
    uint256 public constant EMERGENCY_BPS = 1_500;
    uint256 public constant INSURANCE_BPS = 1_000;
    uint256 public constant GROWTH_BPS = 1_000;

    /// @notice Immutable global emergency controller (Goldbit Emergency Integration Specification v1.0).
    IEmergencyController public immutable emergencyController;

    address public operationsWallet;
    address public developmentWallet;
    address public emergencyWallet;
    address public insuranceWallet;
    address public growthWallet;

    error ZeroAddress();
    error ZeroBalance();
    error NativeTransferFailed();

    /// @dev Goldbit Emergency Integration Specification v1.0.
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);

    event FeesDistributed(
        address indexed asset,
        uint256 totalAmount,
        uint256 operationsAmount,
        uint256 developmentAmount,
        uint256 emergencyAmount,
        uint256 insuranceAmount,
        uint256 growthAmount
    );

    event WalletUpdated(uint8 indexed walletType, address indexed previousWallet, address indexed newWallet);

    /**
     * @notice Deploys TreasuryManagerV2 with routing wallets and emergency integration.
     * @param initialOperationsWallet Operations wallet (40%).
     * @param initialDevelopmentWallet Development wallet (25%).
     * @param initialEmergencyWallet Emergency wallet (15%).
     * @param initialInsuranceWallet Insurance wallet (10%).
     * @param initialGrowthWallet Growth wallet (10% + remainder).
     * @param emergencyController_ Address of the deployed `EmergencyController`.
     */
    constructor(
        address initialOperationsWallet,
        address initialDevelopmentWallet,
        address initialEmergencyWallet,
        address initialInsuranceWallet,
        address initialGrowthWallet,
        address emergencyController_
    ) Ownable(msg.sender) {
        if (emergencyController_ == address(0)) {
            revert EmergencyControllerZeroAddress();
        }
        emergencyController = IEmergencyController(emergencyController_);
        emit EmergencyControllerLinked(emergencyController_);

        _setOperationsWallet(initialOperationsWallet);
        _setDevelopmentWallet(initialDevelopmentWallet);
        _setEmergencyWallet(initialEmergencyWallet);
        _setInsuranceWallet(initialInsuranceWallet);
        _setGrowthWallet(initialGrowthWallet);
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

    /**
     * @notice Accepts native ETH revenue deposits.
     * @dev Available during global `PAUSED` and `INCIDENT_REVIEW`.
     */
    receive() external payable {}

    /**
     * @notice Distributes the contract's full native ETH balance across routing wallets.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function distributeFees() external whenOperationsActive nonReentrant {
        uint256 balance = address(this).balance;
        if (balance == 0) {
            revert ZeroBalance();
        }

        (
            uint256 operationsAmount,
            uint256 developmentAmount,
            uint256 emergencyAmount,
            uint256 insuranceAmount,
            uint256 growthAmount
        ) = _calculateSplits(balance);

        _transferNative(operationsWallet, operationsAmount);
        _transferNative(developmentWallet, developmentAmount);
        _transferNative(emergencyWallet, emergencyAmount);
        _transferNative(insuranceWallet, insuranceAmount);
        _transferNative(growthWallet, growthAmount);

        emit FeesDistributed(
            address(0),
            balance,
            operationsAmount,
            developmentAmount,
            emergencyAmount,
            insuranceAmount,
            growthAmount
        );
    }

    /**
     * @notice Distributes the contract's full ERC20 balance for `token` across routing wallets.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     * @param token ERC20 token to distribute (must not be the zero address).
     */
    function distributeFees(address token) external whenOperationsActive nonReentrant {
        if (token == address(0)) {
            revert ZeroAddress();
        }

        IERC20 asset = IERC20(token);
        uint256 balance = asset.balanceOf(address(this));
        if (balance == 0) {
            revert ZeroBalance();
        }

        (
            uint256 operationsAmount,
            uint256 developmentAmount,
            uint256 emergencyAmount,
            uint256 insuranceAmount,
            uint256 growthAmount
        ) = _calculateSplits(balance);

        asset.safeTransfer(operationsWallet, operationsAmount);
        asset.safeTransfer(developmentWallet, developmentAmount);
        asset.safeTransfer(emergencyWallet, emergencyAmount);
        asset.safeTransfer(insuranceWallet, insuranceAmount);
        asset.safeTransfer(growthWallet, growthAmount);

        emit FeesDistributed(
            token,
            balance,
            operationsAmount,
            developmentAmount,
            emergencyAmount,
            insuranceAmount,
            growthAmount
        );
    }

    /**
     * @notice Updates the operations wallet. Restricted to the owner.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setOperationsWallet(address newWallet) external onlyOwner whenOperationsActive {
        _setOperationsWallet(newWallet);
    }

    /**
     * @notice Updates the development wallet. Restricted to the owner.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setDevelopmentWallet(address newWallet) external onlyOwner whenOperationsActive {
        _setDevelopmentWallet(newWallet);
    }

    /**
     * @notice Updates the emergency wallet. Restricted to the owner.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setEmergencyWallet(address newWallet) external onlyOwner whenOperationsActive {
        _setEmergencyWallet(newWallet);
    }

    /**
     * @notice Updates the insurance wallet. Restricted to the owner.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setInsuranceWallet(address newWallet) external onlyOwner whenOperationsActive {
        _setInsuranceWallet(newWallet);
    }

    /**
     * @notice Updates the growth wallet. Restricted to the owner.
     * @dev Reverts with `ProtocolOperationsPaused` when EmergencyController is not NORMAL.
     */
    function setGrowthWallet(address newWallet) external onlyOwner whenOperationsActive {
        _setGrowthWallet(newWallet);
    }

    function _calculateSplits(
        uint256 total
    )
        private
        pure
        returns (
            uint256 operationsAmount,
            uint256 developmentAmount,
            uint256 emergencyAmount,
            uint256 insuranceAmount,
            uint256 growthAmount
        )
    {
        operationsAmount = (total * OPERATIONS_BPS) / BPS_DENOMINATOR;
        developmentAmount = (total * DEVELOPMENT_BPS) / BPS_DENOMINATOR;
        emergencyAmount = (total * EMERGENCY_BPS) / BPS_DENOMINATOR;
        insuranceAmount = (total * INSURANCE_BPS) / BPS_DENOMINATOR;

        uint256 allocated = operationsAmount + developmentAmount + emergencyAmount + insuranceAmount;
        growthAmount = total - allocated;
    }

    function _transferNative(address recipient, uint256 amount) private {
        if (amount == 0) {
            return;
        }
        (bool success, ) = payable(recipient).call{value: amount}("");
        if (!success) {
            revert NativeTransferFailed();
        }
    }

    function _setOperationsWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = operationsWallet;
        operationsWallet = newWallet;
        emit WalletUpdated(0, previous, newWallet);
    }

    function _setDevelopmentWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = developmentWallet;
        developmentWallet = newWallet;
        emit WalletUpdated(1, previous, newWallet);
    }

    function _setEmergencyWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = emergencyWallet;
        emergencyWallet = newWallet;
        emit WalletUpdated(2, previous, newWallet);
    }

    function _setInsuranceWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = insuranceWallet;
        insuranceWallet = newWallet;
        emit WalletUpdated(3, previous, newWallet);
    }

    function _setGrowthWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = growthWallet;
        growthWallet = newWallet;
        emit WalletUpdated(4, previous, newWallet);
    }
}
