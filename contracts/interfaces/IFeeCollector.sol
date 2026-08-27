// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IFeeCollector
 * @notice Corporate fee hook for Door B client flows (50 BPS deposit / withdrawal).
 */
interface IFeeCollector {
    enum FeeFlow {
        DEPOSIT,
        WITHDRAWAL
    }

    function FEE_BPS() external view returns (uint256);

    function treasuryManager() external view returns (address);

    function calculateFee(uint256 grossAmount) external pure returns (uint256 feeAmount, uint256 netAmount);

    function collectAndRoute(
        address token,
        address payer,
        uint256 grossAmount,
        address netRecipient,
        FeeFlow flowType
    ) external returns (uint256 feeAmount, uint256 netAmount);
}
