// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TreasuryManager
 * @author Goldbit
 * @custom:status SUPERSEDED / NOT DEPLOYED. Replaced by `TreasuryManagerV2`. Not part of the
 *      canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Routes collected platform revenue to five operational wallets using fixed BPS splits.
 * @dev Splits are deterministic: four wallets receive floor(BPS * balance / 10_000);
 *      the growth wallet receives the remainder so no wei or token dust is left behind.
 */
contract TreasuryManager is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @notice Basis-point denominator (10_000 BPS = 100%).
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice Operations wallet allocation: 4_000 BPS (40%).
    uint256 public constant OPERATIONS_BPS = 4_000;

    /// @notice Development wallet allocation: 2_500 BPS (25%).
    uint256 public constant DEVELOPMENT_BPS = 2_500;

    /// @notice Emergency wallet allocation: 1_500 BPS (15%).
    uint256 public constant EMERGENCY_BPS = 1_500;

    /// @notice Insurance wallet allocation: 1_000 BPS (10%).
    uint256 public constant INSURANCE_BPS = 1_000;

    /// @notice Growth wallet allocation: 1_000 BPS (10%); receives rounding remainder.
    uint256 public constant GROWTH_BPS = 1_000;

    /// @notice Wallet receiving the operations share.
    address public operationsWallet;

    /// @notice Wallet receiving the development share.
    address public developmentWallet;

    /// @notice Wallet receiving the emergency share.
    address public emergencyWallet;

    /// @notice Wallet receiving the insurance share.
    address public insuranceWallet;

    /// @notice Wallet receiving the growth share and any undistributed rounding dust.
    address public growthWallet;

    /// @dev Thrown when a required address is zero.
    error ZeroAddress();

    /// @dev Thrown when there is nothing to distribute.
    error ZeroBalance();

    /// @dev Thrown when native ETH transfer fails.
    error NativeTransferFailed();

    /**
     * @notice Emitted after a successful fee distribution.
     * @param asset Native ETH when `token` is zero; otherwise the ERC20 token address.
     * @param totalAmount Total amount distributed for this asset.
     * @param operationsAmount Amount sent to the operations wallet.
     * @param developmentAmount Amount sent to the development wallet.
     * @param emergencyAmount Amount sent to the emergency wallet.
     * @param insuranceAmount Amount sent to the insurance wallet.
     * @param growthAmount Amount sent to the growth wallet (includes remainder).
     */
    event FeesDistributed(
        address indexed asset,
        uint256 totalAmount,
        uint256 operationsAmount,
        uint256 developmentAmount,
        uint256 emergencyAmount,
        uint256 insuranceAmount,
        uint256 growthAmount
    );

    /**
     * @notice Emitted when an owner updates a routing wallet.
     * @param walletType Identifier: 0 operations, 1 development, 2 emergency, 3 insurance, 4 growth.
     * @param previousWallet Prior wallet address.
     * @param newWallet New wallet address.
     */
    event WalletUpdated(uint8 indexed walletType, address indexed previousWallet, address indexed newWallet);

    /**
     * @notice Deploys the treasury with initial routing wallets.
     * @param initialOperationsWallet Operations wallet (40%).
     * @param initialDevelopmentWallet Development wallet (25%).
     * @param initialEmergencyWallet Emergency wallet (15%).
     * @param initialInsuranceWallet Insurance wallet (10%).
     * @param initialGrowthWallet Growth wallet (10% + remainder).
     */
    constructor(
        address initialOperationsWallet,
        address initialDevelopmentWallet,
        address initialEmergencyWallet,
        address initialInsuranceWallet,
        address initialGrowthWallet
    ) Ownable(msg.sender) {
        _setOperationsWallet(initialOperationsWallet);
        _setDevelopmentWallet(initialDevelopmentWallet);
        _setEmergencyWallet(initialEmergencyWallet);
        _setInsuranceWallet(initialInsuranceWallet);
        _setGrowthWallet(initialGrowthWallet);
    }

    /**
     * @notice Accepts native ETH revenue deposits.
     */
    receive() external payable {}

    /**
     * @notice Distributes the contract's full native ETH balance across routing wallets.
     * @dev Callable by anyone. Uses fixed BPS math; growth wallet absorbs rounding remainder.
     */
    function distributeFees() external nonReentrant {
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
     * @dev Callable by anyone. Works with any standard ERC20 (e.g. USDC). Growth wallet absorbs remainder.
     * @param token ERC20 token to distribute (must not be the zero address).
     */
    function distributeFees(address token) external nonReentrant {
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
     * @param newWallet New operations wallet address.
     */
    function setOperationsWallet(address newWallet) external onlyOwner {
        _setOperationsWallet(newWallet);
    }

    /**
     * @notice Updates the development wallet. Restricted to the owner.
     * @param newWallet New development wallet address.
     */
    function setDevelopmentWallet(address newWallet) external onlyOwner {
        _setDevelopmentWallet(newWallet);
    }

    /**
     * @notice Updates the emergency wallet. Restricted to the owner.
     * @param newWallet New emergency wallet address.
     */
    function setEmergencyWallet(address newWallet) external onlyOwner {
        _setEmergencyWallet(newWallet);
    }

    /**
     * @notice Updates the insurance wallet. Restricted to the owner.
     * @param newWallet New insurance wallet address.
     */
    function setInsuranceWallet(address newWallet) external onlyOwner {
        _setInsuranceWallet(newWallet);
    }

    /**
     * @notice Updates the growth wallet. Restricted to the owner.
     * @param newWallet New growth wallet address.
     */
    function setGrowthWallet(address newWallet) external onlyOwner {
        _setGrowthWallet(newWallet);
    }

    /**
     * @notice Computes exact per-wallet amounts for a given balance.
     * @dev First four wallets use floor division; growth receives `total - sum(others)` so
     *      `operations + development + emergency + insurance + growth == total` always holds.
     * @param total Total balance to split.
     * @return operationsAmount Operations share.
     * @return developmentAmount Development share.
     * @return emergencyAmount Emergency share.
     * @return insuranceAmount Insurance share.
     * @return growthAmount Growth share including any rounding remainder.
     */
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

    /**
     * @notice Sends native ETH to a recipient.
     * @param recipient Destination wallet.
     * @param amount Wei amount to send.
     */
    function _transferNative(address recipient, uint256 amount) private {
        if (amount == 0) {
            return;
        }
        (bool success, ) = payable(recipient).call{value: amount}("");
        if (!success) {
            revert NativeTransferFailed();
        }
    }

    /**
     * @notice Validates and stores the operations wallet.
     * @param newWallet New wallet address.
     */
    function _setOperationsWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = operationsWallet;
        operationsWallet = newWallet;
        emit WalletUpdated(0, previous, newWallet);
    }

    /**
     * @notice Validates and stores the development wallet.
     * @param newWallet New wallet address.
     */
    function _setDevelopmentWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = developmentWallet;
        developmentWallet = newWallet;
        emit WalletUpdated(1, previous, newWallet);
    }

    /**
     * @notice Validates and stores the emergency wallet.
     * @param newWallet New wallet address.
     */
    function _setEmergencyWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = emergencyWallet;
        emergencyWallet = newWallet;
        emit WalletUpdated(2, previous, newWallet);
    }

    /**
     * @notice Validates and stores the insurance wallet.
     * @param newWallet New wallet address.
     */
    function _setInsuranceWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = insuranceWallet;
        insuranceWallet = newWallet;
        emit WalletUpdated(3, previous, newWallet);
    }

    /**
     * @notice Validates and stores the growth wallet.
     * @param newWallet New wallet address.
     */
    function _setGrowthWallet(address newWallet) private {
        if (newWallet == address(0)) {
            revert ZeroAddress();
        }
        address previous = growthWallet;
        growthWallet = newWallet;
        emit WalletUpdated(4, previous, newWallet);
    }
}
