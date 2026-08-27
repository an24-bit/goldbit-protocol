// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEmergencyController} from "../interfaces/IEmergencyController.sol";
import {IClientShareLedgerV1} from "../interfaces/IClientShareLedgerV1.sol";

/**
 * @title RedemptionManagerV1
 * @author Goldbit
 * @custom:status PROTOTYPE / NOT DEPLOYED. Design exploration for a POSSIBLE FUTURE pooled
 *      model only. Goldbit is NON-CUSTODIAL today and does not hold user money; cash-out is
 *      users selling GBIT on a third-party market. Not part of the canonical live system.
 *      See GOLDBIT_CANONICAL_SYSTEM.md (single source of truth).
 * @notice Client redemption queue with instant USDC buffer and standard settlement path.
 * @dev Implements Goldbit Liquidity Architecture v1.0:
 *      - Instant leg: up to `instantLiquidityBps` of request value from on-chain USDC buffer
 *      - Standard leg: remainder fulfilled by settlement operator after off-chain asset sale
 *      - New requests blocked during global pause; in-flight fulfilment remains allowed
 */
contract RedemptionManagerV1 is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant DEFAULT_INSTANT_LIQUIDITY_BPS = 2_500;
    uint256 public constant DEFAULT_STANDARD_SETTLEMENT_SLA = 1 days;

    enum RedemptionStatus {
        Pending,
        PartiallyInstant,
        Fulfilled,
        Cancelled
    }

    struct RedemptionRequest {
        address client;
        uint256 shares;
        uint256 grossValueWei;
        uint256 instantPaidWei;
        uint256 standardDueWei;
        uint256 requestedAt;
        uint256 slaDeadline;
        RedemptionStatus status;
    }

    IClientShareLedgerV1 public immutable shareLedger;
    IERC20 public immutable settlementToken;
    IEmergencyController public immutable emergencyController;

    address public settlementOperator;
    uint256 public instantLiquidityBps;
    uint256 public standardSettlementSla;

    uint256 private _nextRequestId;
    mapping(uint256 => RedemptionRequest) private _requests;
    /// @dev Shares tied to an in-flight request (Pending or PartiallyInstant); cleared on fulfil or cancel.
    mapping(address => uint256) private _encumberedShares;

    uint256[8] private _fiatRailReserved;
    uint256[8] private _safeguardingReserved;
    uint256[40] private __gap;

    error ZeroAddress();
    error UnauthorizedSettlementOperator();
    error ProtocolOperationsPaused();
    error ZeroShareAmount();
    error InsufficientShareBalance();
    error InvalidRequest();
    error InvalidInstantBps();
    error RequestNotPending();
    error OverPayment();
    error InsufficientSettlementLiquidity();
    error ActiveRedemptionExists();

    event SettlementOperatorUpdated(address indexed previousOperator, address indexed newOperator);
    event InstantLiquidityBpsUpdated(uint256 previousBps, uint256 newBps);
    event StandardSettlementSlaUpdated(uint256 previousSla, uint256 newSla);
    event RedemptionRequested(
        uint256 indexed requestId,
        address indexed client,
        uint256 shares,
        uint256 grossValueWei,
        uint256 instantPaidWei,
        uint256 standardDueWei,
        uint256 slaDeadline
    );
    event RedemptionInstantPaid(uint256 indexed requestId, address indexed client, uint256 amountWei);
    event RedemptionFulfilled(uint256 indexed requestId, address indexed client, uint256 totalPaidWei);
    event RedemptionCancelled(uint256 indexed requestId, address indexed client);

    modifier whenNewRequestsAllowed() {
        if (!emergencyController.isNormal()) revert ProtocolOperationsPaused();
        _;
    }

    modifier onlySettlementOperator() {
        if (msg.sender != settlementOperator) revert UnauthorizedSettlementOperator();
        _;
    }

    constructor(
        address shareLedger_,
        address settlementToken_,
        address emergencyController_,
        address settlementOperator_
    ) Ownable(msg.sender) {
        if (
            shareLedger_ == address(0) ||
            settlementToken_ == address(0) ||
            emergencyController_ == address(0) ||
            settlementOperator_ == address(0)
        ) {
            revert ZeroAddress();
        }

        shareLedger = IClientShareLedgerV1(shareLedger_);
        settlementToken = IERC20(settlementToken_);
        emergencyController = IEmergencyController(emergencyController_);
        settlementOperator = settlementOperator_;
        instantLiquidityBps = DEFAULT_INSTANT_LIQUIDITY_BPS;
        standardSettlementSla = DEFAULT_STANDARD_SETTLEMENT_SLA;
    }

    function requestRedemption(uint256 shares)
        external
        whenNewRequestsAllowed
        nonReentrant
        returns (uint256 requestId)
    {
        if (shares == 0) revert ZeroShareAmount();
        if (_encumberedShares[msg.sender] > 0) revert ActiveRedemptionExists();
        if (shareLedger.shareBalance(msg.sender) < shares) revert InsufficientShareBalance();

        uint256 grossValueWei = shareLedger.valueWeiForShares(shares);
        uint256 instantCapWei = (grossValueWei * instantLiquidityBps) / BPS_DENOMINATOR;
        uint256 bufferBalance = settlementToken.balanceOf(address(this));
        uint256 instantPaidWei = instantCapWei > bufferBalance ? bufferBalance : instantCapWei;
        uint256 standardDueWei = grossValueWei - instantPaidWei;

        requestId = _nextRequestId++;
        uint256 deadline = block.timestamp + standardSettlementSla;

        RedemptionStatus initialStatus = standardDueWei == 0
            ? RedemptionStatus.Fulfilled
            : (instantPaidWei > 0 ? RedemptionStatus.PartiallyInstant : RedemptionStatus.Pending);

        _requests[requestId] = RedemptionRequest({
            client: msg.sender,
            shares: shares,
            grossValueWei: grossValueWei,
            instantPaidWei: instantPaidWei,
            standardDueWei: standardDueWei,
            requestedAt: block.timestamp,
            slaDeadline: deadline,
            status: initialStatus
        });

        if (instantPaidWei > 0) {
            settlementToken.safeTransfer(msg.sender, instantPaidWei);
            emit RedemptionInstantPaid(requestId, msg.sender, instantPaidWei);
        }

        if (standardDueWei == 0) {
            shareLedger.burnShares(msg.sender, shares);
            _requests[requestId].status = RedemptionStatus.Fulfilled;
            emit RedemptionFulfilled(requestId, msg.sender, grossValueWei);
        } else {
            _encumberedShares[msg.sender] = shares;
        }

        emit RedemptionRequested(
            requestId,
            msg.sender,
            shares,
            grossValueWei,
            instantPaidWei,
            standardDueWei,
            deadline
        );
    }

    /**
     * @notice Fulfils the standard leg after off-chain asset sale / fiat conversion.
     * @dev Callable during global pause so segregated client money can still be returned.
     */
    function fulfillStandardRedemption(uint256 requestId, uint256 paymentAmountWei)
        external
        onlySettlementOperator
        nonReentrant
    {
        RedemptionRequest storage request = _requirePending(requestId);

        if (paymentAmountWei != request.standardDueWei) revert OverPayment();
        if (settlementToken.balanceOf(address(this)) < paymentAmountWei) {
            revert InsufficientSettlementLiquidity();
        }

        settlementToken.safeTransfer(request.client, paymentAmountWei);
        shareLedger.burnShares(request.client, request.shares);
        _encumberedShares[request.client] = 0;

        request.status = RedemptionStatus.Fulfilled;

        emit RedemptionFulfilled(requestId, request.client, request.grossValueWei);
    }

    /**
     * @notice Cancels a pending request if settlement cannot complete.
     * @dev If an instant leg was already paid, burns the encumbered shares so the client
     *      cannot request again and drain the buffer. Zero-instant cancels retain shares.
     */
    function cancelRedemption(uint256 requestId) external onlyOwner nonReentrant {
        RedemptionRequest storage request = _requirePending(requestId);
        if (request.instantPaidWei > 0) {
            shareLedger.burnShares(request.client, request.shares);
        }
        _encumberedShares[request.client] = 0;
        request.status = RedemptionStatus.Cancelled;
        emit RedemptionCancelled(requestId, request.client);
    }

    function getRedemptionRequest(uint256 requestId) external view returns (RedemptionRequest memory) {
        return _requests[requestId];
    }

    function nextRequestId() external view returns (uint256) {
        return _nextRequestId;
    }

    function setSettlementOperator(address newOperator) external onlyOwner {
        if (newOperator == address(0)) revert ZeroAddress();
        emit SettlementOperatorUpdated(settlementOperator, newOperator);
        settlementOperator = newOperator;
    }

    function setInstantLiquidityBps(uint256 newBps) external onlyOwner {
        if (newBps > BPS_DENOMINATOR) revert InvalidInstantBps();
        emit InstantLiquidityBpsUpdated(instantLiquidityBps, newBps);
        instantLiquidityBps = newBps;
    }

    function setStandardSettlementSla(uint256 newSla) external onlyOwner {
        emit StandardSettlementSlaUpdated(standardSettlementSla, newSla);
        standardSettlementSla = newSla;
    }

    function _requirePending(uint256 requestId) internal view returns (RedemptionRequest storage request) {
        request = _requests[requestId];
        if (request.client == address(0)) revert InvalidRequest();
        if (
            request.status != RedemptionStatus.Pending &&
            request.status != RedemptionStatus.PartiallyInstant
        ) {
            revert RequestNotPending();
        }
    }
}
