// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "../interfaces/IEmergencyController.sol";
import {IFeeCollector} from "../interfaces/IFeeCollector.sol";

/**
 * @title ClientPoolLedgerStub
 * @author Goldbit
 * @custom:status BLUEPRINT PROTOTYPE — deployed only on the separate, disclaimed
 *      `blueprint-addresses.json` manifest (uses a MOCK stablecoin, not real money).
 *      Not the canonical live system and not a live consumer product.
 *      See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Sepolia infrastructure stub — Goldbit Units with FeeCollector hooks (demo NAV 1:1 net).
 * @dev Units track net pool credits after deposit fee. Full gross £10k withdraw requires pool depth
 *      matching blueprint Scenario B (see Goldbit_10_10_Blueprint.md). NOT a live UK consumer product.
 */
contract ClientPoolLedgerStub is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable settlementToken;
    IFeeCollector public immutable feeCollector;
    IEmergencyController public immutable emergencyController;

    mapping(address => uint256) private _unitBalance;
    uint256 private _totalUnits;

    error ZeroAddress();
    error ZeroAmount();
    error InsufficientUnits();
    error ProtocolOperationsPaused();

    event Deposited(
        address indexed client,
        uint256 grossAmount,
        uint256 feeAmount,
        uint256 netUnits,
        uint256 unitBalance
    );
    event Withdrawn(
        address indexed client,
        uint256 grossAmount,
        uint256 feeAmount,
        uint256 netPaid,
        uint256 unitBalance
    );

    modifier whenOperationsActive() {
        if (!emergencyController.isNormal()) {
            revert ProtocolOperationsPaused();
        }
        _;
    }

    constructor(address settlementToken_, address feeCollector_, address emergencyController_) {
        if (settlementToken_ == address(0) || feeCollector_ == address(0) || emergencyController_ == address(0)) {
            revert ZeroAddress();
        }
        settlementToken = IERC20(settlementToken_);
        feeCollector = IFeeCollector(feeCollector_);
        emergencyController = IEmergencyController(emergencyController_);
    }

    function unitBalance(address client) external view returns (uint256) {
        return _unitBalance[client];
    }

    function totalUnits() external view returns (uint256) {
        return _totalUnits;
    }

    /**
     * @notice Demo deposit — credits net Units 1:1 after 50 BPS corporate fee via FeeCollector.
     */
    function deposit(uint256 grossAmount) external whenOperationsActive nonReentrant {
        if (grossAmount == 0) {
            revert ZeroAmount();
        }

        (uint256 feeAmount, uint256 netAmount) = feeCollector.collectAndRoute(
            address(settlementToken),
            msg.sender,
            grossAmount,
            address(this),
            IFeeCollector.FeeFlow.DEPOSIT
        );

        _unitBalance[msg.sender] += netAmount;
        _totalUnits += netAmount;

        emit Deposited(msg.sender, grossAmount, feeAmount, netAmount, _unitBalance[msg.sender]);
    }

    /**
     * @notice Demo withdrawal — gross Units redeemed via FeeCollector (50 BPS corporate fee).
     */
    function withdraw(uint256 grossUnits) external whenOperationsActive nonReentrant {
        if (grossUnits == 0) {
            revert ZeroAmount();
        }
        if (_unitBalance[msg.sender] < grossUnits) {
            revert InsufficientUnits();
        }

        _unitBalance[msg.sender] -= grossUnits;
        _totalUnits -= grossUnits;

        settlementToken.forceApprove(address(feeCollector), grossUnits);

        (uint256 feeAmount, uint256 netAmount) = feeCollector.collectAndRoute(
            address(settlementToken),
            address(this),
            grossUnits,
            msg.sender,
            IFeeCollector.FeeFlow.WITHDRAWAL
        );

        emit Withdrawn(msg.sender, grossUnits, feeAmount, netAmount, _unitBalance[msg.sender]);
    }
}
