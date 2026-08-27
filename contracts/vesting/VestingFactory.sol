// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {GoldbitGrantVestingVault} from "./GoldbitGrantVestingVault.sol";

/**
 * @title VestingFactory
 * @author Goldbit
 * @notice Deploys isolated GBIT grant vaults from the growth reserve allocation (max 3.5M GBIT).
 * @dev No minting, no USDC redemption. See docs/regulatory/Goldbit_10_10_Blueprint.md
 */
contract VestingFactory is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant CLIFF_DURATION = 365 days;
    uint256 public constant VESTING_DURATION = 4 * 365 days;
    uint256 public constant MAX_GROWTH_GRANT_WEI = 3_500_000 ether;

    IERC20 public immutable grantToken;

    uint256 public nextGrantId;
    uint256 public totalGranted;

    enum GrantType {
        PARTNER,
        LOYALTY,
        TEAM
    }

    struct GrantRecord {
        address beneficiary;
        address vault;
        uint256 amount;
        GrantType grantType;
        uint64 startTimestamp;
        uint64 durationSeconds;
    }

    mapping(uint256 => GrantRecord) public grants;

    error ZeroAddress();
    error ZeroAmount();
    error GrantCapExceeded();
    error InvalidBeneficiary();

    event GrantCreated(
        uint256 indexed grantId,
        address indexed beneficiary,
        address indexed vault,
        uint256 amount,
        GrantType grantType,
        uint64 startTimestamp,
        uint64 durationSeconds
    );

    constructor(address grantToken_) Ownable(msg.sender) {
        if (grantToken_ == address(0)) {
            revert ZeroAddress();
        }
        grantToken = IERC20(grantToken_);
    }

    /**
     * @notice Creates a vesting vault, atomically funded from `msg.sender` (growth reserve wallet).
     */
    function createGrant(
        address beneficiary,
        uint256 amount,
        GrantType grantType
    ) external onlyOwner nonReentrant returns (uint256 grantId, address vault) {
        if (beneficiary == address(0)) {
            revert InvalidBeneficiary();
        }
        if (amount == 0) {
            revert ZeroAmount();
        }
        if (totalGranted + amount > MAX_GROWTH_GRANT_WEI) {
            revert GrantCapExceeded();
        }

        grantId = nextGrantId++;
        uint64 startTimestamp = uint64(block.timestamp + CLIFF_DURATION);
        uint64 durationSeconds = uint64(VESTING_DURATION);

        GoldbitGrantVestingVault grantVault = new GoldbitGrantVestingVault(
            grantId,
            beneficiary,
            address(grantToken),
            amount,
            startTimestamp,
            durationSeconds
        );
        vault = address(grantVault);

        grantToken.safeTransferFrom(msg.sender, vault, amount);
        totalGranted += amount;

        grants[grantId] = GrantRecord({
            beneficiary: beneficiary,
            vault: vault,
            amount: amount,
            grantType: grantType,
            startTimestamp: startTimestamp,
            durationSeconds: durationSeconds
        });

        emit GrantCreated(grantId, beneficiary, vault, amount, grantType, startTimestamp, durationSeconds);
    }
}
