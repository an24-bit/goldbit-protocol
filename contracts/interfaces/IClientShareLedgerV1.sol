// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IClientShareLedgerV1
 * @notice On-chain record of client Goldbit Units (pro-rata client pool positions).
 * @dev Units are not GBIT tokens and not company equity. Mint/burn is custodian-gated.
 */
interface IClientShareLedgerV1 {
    function totalShares() external view returns (uint256);

    function shareBalance(address client) external view returns (uint256);

    function navPerShareWei() external view returns (uint256);

    function valueWeiForShares(uint256 shares) external view returns (uint256);

    function mintShares(address client, uint256 shares) external;

    function burnShares(address client, uint256 shares) external;
}
