// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IPyth} from "../interfaces/IPyth.sol";

/**
 * @title MockPyth
 * @notice Test-only Pyth contract for Hardhat tests.
 * @dev Not part of the Goldbit protocol.
 */
contract MockPyth is IPyth {
    mapping(bytes32 => Price) private _prices;
    mapping(bytes32 => bool) private _configured;

    bool private _revertOnUpdate;

    error PriceFeedNotConfigured();
    error StalePrice();
    error MockUpdateReverted();

    function setPrice(
        bytes32 priceId_,
        int64 price_,
        uint64 conf_,
        int32 expo_,
        uint publishTime_
    ) external {
        _prices[priceId_] = Price({
            price: price_,
            conf: conf_,
            expo: expo_,
            publishTime: publishTime_
        });
        _configured[priceId_] = true;
    }

    function setRevertOnUpdate(bool enabled) external {
        _revertOnUpdate = enabled;
    }

    function updatePriceFeeds(bytes[] calldata) external payable {
        if (_revertOnUpdate) {
            revert MockUpdateReverted();
        }
    }

    function getPriceNoOlderThan(bytes32 id, uint age) external view returns (Price memory price) {
        if (!_configured[id]) {
            revert PriceFeedNotConfigured();
        }

        price = _prices[id];
        if (price.publishTime > 0 && block.timestamp > price.publishTime + age) {
            revert StalePrice();
        }
    }
}
