// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "../interfaces/IEmergencyController.sol";
import {IFeeCollector} from "../interfaces/IFeeCollector.sol";

/**
 * @title FeeCollector
 * @author Goldbit
 * @notice Deducts 50 BPS corporate fees on Door B deposit/withdrawal flows and forwards to TreasuryManagerV2.
 * @dev Does not execute portfolio trades or hold client funds long-term — routes fees only.
 *      See docs/regulatory/Goldbit_10_10_Blueprint.md
 */
contract FeeCollector is Ownable, ReentrancyGuard, IFeeCollector {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant FEE_BPS = 50;

    IEmergencyController public immutable emergencyController;
    address public immutable treasuryManager;

    mapping(address => bool) public authorizedCallers;

    error ZeroAddress();
    error ZeroAmount();
    error UnauthorizedCaller();
    error ProtocolOperationsPaused();
    error EmergencyControllerZeroAddress();

    event EmergencyControllerLinked(address indexed emergencyController);
    event TreasuryManagerLinked(address indexed treasuryManager);
    event AuthorizedCallerUpdated(address indexed caller, bool authorized);
    event FeeCollected(
        address indexed payer,
        address indexed token,
        FeeFlow indexed flowType,
        uint256 grossAmount,
        uint256 feeAmount,
        uint256 netAmount
    );

    modifier whenOperationsActive() {
        if (!emergencyController.isNormal()) {
            revert ProtocolOperationsPaused();
        }
        _;
    }

    modifier onlyAuthorizedCaller() {
        if (!authorizedCallers[msg.sender] && msg.sender != owner()) {
            revert UnauthorizedCaller();
        }
        _;
    }

    constructor(address emergencyController_, address treasuryManager_) Ownable(msg.sender) {
        if (emergencyController_ == address(0) || treasuryManager_ == address(0)) {
            revert ZeroAddress();
        }
        emergencyController = IEmergencyController(emergencyController_);
        treasuryManager = treasuryManager_;
        emit EmergencyControllerLinked(emergencyController_);
        emit TreasuryManagerLinked(treasuryManager_);
    }

    function calculateFee(uint256 grossAmount) public pure returns (uint256 feeAmount, uint256 netAmount) {
        feeAmount = (grossAmount * FEE_BPS) / BPS_DENOMINATOR;
        netAmount = grossAmount - feeAmount;
    }

    /**
     * @notice Pulls `grossAmount` from `payer`, sends fee to treasury, net to `netRecipient`.
     * @dev `payer` must have approved this contract for at least `grossAmount`.
     */
    function collectAndRoute(
        address token,
        address payer,
        uint256 grossAmount,
        address netRecipient,
        FeeFlow flowType
    )
        external
        onlyAuthorizedCaller
        whenOperationsActive
        nonReentrant
        returns (uint256 feeAmount, uint256 netAmount)
    {
        if (token == address(0) || payer == address(0) || netRecipient == address(0)) {
            revert ZeroAddress();
        }
        if (grossAmount == 0) {
            revert ZeroAmount();
        }

        (feeAmount, netAmount) = calculateFee(grossAmount);

        IERC20 asset = IERC20(token);
        asset.safeTransferFrom(payer, address(this), grossAmount);
        if (feeAmount > 0) {
            asset.safeTransfer(treasuryManager, feeAmount);
        }
        if (netAmount > 0) {
            asset.safeTransfer(netRecipient, netAmount);
        }

        emit FeeCollected(payer, token, flowType, grossAmount, feeAmount, netAmount);
    }

    function setAuthorizedCaller(address caller, bool authorized) external onlyOwner {
        if (caller == address(0)) {
            revert ZeroAddress();
        }
        authorizedCallers[caller] = authorized;
        emit AuthorizedCallerUpdated(caller, authorized);
    }
}
