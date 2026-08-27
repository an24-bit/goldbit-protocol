// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

/**
 * @title GoldbitToken
 * @author Goldbit
 * @notice Fixed-supply ERC20 token for the Goldbit platform.
 * @dev The entire maximum supply is minted once to the deployer in the constructor.
 *      There is no public or external mint path; supply can only decrease via burns.
 */
contract GoldbitToken is ERC20, ERC20Burnable {
    /// @notice Absolute maximum total supply: 10,000,000 GBIT (18 decimals).
    uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;

    /**
     * @notice Deploys Goldbit (GBIT) and mints the full capped supply to `msg.sender`.
     * @dev No further tokens can ever be created after deployment.
     */
    constructor() ERC20("Goldbit", "GBIT") {
        _mint(msg.sender, MAX_SUPPLY);
    }
}
