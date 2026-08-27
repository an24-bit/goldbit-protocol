// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {VestingWallet} from "@openzeppelin/contracts/finance/VestingWallet.sol";

/**
 * @title GoldbitGrantVestingVault
 * @notice Isolated GBIT grant vault — 1-year cliff (delayed start) + 4-year linear unlock.
 * @dev Schedule is immutable after deployment. Beneficiary is VestingWallet owner and calls release(token).
 */
contract GoldbitGrantVestingVault is VestingWallet {
    uint256 public immutable grantAmount;
    address public immutable grantToken;
    uint256 public immutable grantId;

    event GrantVaultInitialized(
        uint256 indexed grantId,
        address indexed beneficiary,
        address indexed token,
        uint256 amount,
        uint64 startTimestamp,
        uint64 durationSeconds
    );

    constructor(
        uint256 grantId_,
        address beneficiary,
        address grantToken_,
        uint256 grantAmount_,
        uint64 startTimestamp,
        uint64 durationSeconds
    ) payable VestingWallet(beneficiary, startTimestamp, durationSeconds) {
        grantId = grantId_;
        grantToken = grantToken_;
        grantAmount = grantAmount_;
        emit GrantVaultInitialized(grantId_, beneficiary, grantToken_, grantAmount_, startTimestamp, durationSeconds);
    }
}
