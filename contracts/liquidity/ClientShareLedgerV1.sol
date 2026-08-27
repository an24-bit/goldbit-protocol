// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IClientShareLedgerV1} from "../interfaces/IClientShareLedgerV1.sol";

/**
 * @title ClientShareLedgerV1
 * @author Goldbit
 * @custom:status PROTOTYPE / NOT DEPLOYED. Design exploration for a POSSIBLE FUTURE pooled
 *      model only. Goldbit is NON-CUSTODIAL today and does not hold user money. Not part of
 *      the canonical live system. See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Records client Goldbit Units — pro-rata claims on the segregated client asset pool.
 * @dev Mint/burn is restricted to authorised custodian and redemption modules.
 *      NAV is published by an authorised operator (mirrors off-chain valuation cycle).
 *      This ledger does not hold client fiat; safeguarding is off-chain at FCA-authorised partners.
 */
contract ClientShareLedgerV1 is Ownable, ReentrancyGuard, IClientShareLedgerV1 {
    uint256 public constant MIN_NAV_PER_SHARE = 1;

    address public custodianOperator;
    address public navPublisher;
    address public redemptionManager;

    uint256 private _totalShares;
    uint256 private _navPerShareWei;

    mapping(address => uint256) private _shareBalance;

    uint256[8] private _reportingReserved;
    uint256[8] private _auditReserved;
    uint256[40] private __gap;

    error ZeroAddress();
    error UnauthorizedCustodian();
    error UnauthorizedNavPublisher();
    error UnauthorizedRedemptionManager();
    error ZeroShareAmount();
    error InsufficientShareBalance();
    error InvalidNavPerShare();

    event CustodianOperatorUpdated(address indexed previousOperator, address indexed newOperator);
    event NavPublisherUpdated(address indexed previousPublisher, address indexed newPublisher);
    event RedemptionManagerUpdated(address indexed previousManager, address indexed newManager);
    event NavPerShareUpdated(uint256 previousNavWei, uint256 newNavWei, uint256 timestamp);
    event SharesMinted(address indexed client, uint256 shares, uint256 totalClientShares);
    event SharesBurned(address indexed client, uint256 shares, uint256 totalClientShares);

    modifier onlyCustodian() {
        if (msg.sender != custodianOperator) revert UnauthorizedCustodian();
        _;
    }

    modifier onlyNavPublisher() {
        if (msg.sender != navPublisher) revert UnauthorizedNavPublisher();
        _;
    }

    modifier onlyRedemptionManager() {
        if (msg.sender != redemptionManager) revert UnauthorizedRedemptionManager();
        _;
    }

    constructor(address custodianOperator_, address navPublisher_) Ownable(msg.sender) {
        if (custodianOperator_ == address(0) || navPublisher_ == address(0)) {
            revert ZeroAddress();
        }
        custodianOperator = custodianOperator_;
        navPublisher = navPublisher_;
        _navPerShareWei = 1 ether;
    }

    function totalShares() external view returns (uint256) {
        return _totalShares;
    }

    function shareBalance(address client) external view returns (uint256) {
        return _shareBalance[client];
    }

    function navPerShareWei() external view returns (uint256) {
        return _navPerShareWei;
    }

    function valueWeiForShares(uint256 shares) public view returns (uint256) {
        return (shares * _navPerShareWei) / 1 ether;
    }

    /**
     * @notice Mints client units after segregated client money is received off-chain.
     * @dev Callable only by the authorised custodian operator (regulated deposit path).
     */
    function mintShares(address client, uint256 shares) external onlyCustodian nonReentrant {
        if (client == address(0)) revert ZeroAddress();
        if (shares == 0) revert ZeroShareAmount();

        _shareBalance[client] += shares;
        _totalShares += shares;

        emit SharesMinted(client, shares, _shareBalance[client]);
    }

    /**
     * @notice Burns client units when redemption is fulfilled or position closed.
     */
    function burnShares(address client, uint256 shares) external onlyRedemptionManager nonReentrant {
        if (shares == 0) revert ZeroShareAmount();
        if (_shareBalance[client] < shares) revert InsufficientShareBalance();

        _shareBalance[client] -= shares;
        _totalShares -= shares;

        emit SharesBurned(client, shares, _shareBalance[client]);
    }

    /**
     * @notice Publishes NAV per share (18-decimal GBP/USD equivalent wei precision).
     */
    function updateNavPerShare(uint256 newNavPerShareWei) external onlyNavPublisher {
        if (newNavPerShareWei < MIN_NAV_PER_SHARE) revert InvalidNavPerShare();

        uint256 previous = _navPerShareWei;
        _navPerShareWei = newNavPerShareWei;

        emit NavPerShareUpdated(previous, newNavPerShareWei, block.timestamp);
    }

    function setCustodianOperator(address newOperator) external onlyOwner {
        if (newOperator == address(0)) revert ZeroAddress();
        emit CustodianOperatorUpdated(custodianOperator, newOperator);
        custodianOperator = newOperator;
    }

    function setNavPublisher(address newPublisher) external onlyOwner {
        if (newPublisher == address(0)) revert ZeroAddress();
        emit NavPublisherUpdated(navPublisher, newPublisher);
        navPublisher = newPublisher;
    }

    function setRedemptionManager(address newManager) external onlyOwner {
        if (newManager == address(0)) revert ZeroAddress();
        emit RedemptionManagerUpdated(redemptionManager, newManager);
        redemptionManager = newManager;
    }
}
