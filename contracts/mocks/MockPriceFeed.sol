// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MockPriceFeed
 * @notice Test-only mock implementing `IGoldbitPriceFeed` for Hardhat unit tests.
 * @dev Not part of the Goldbit protocol; used exclusively by the testing framework.
 */
contract MockPriceFeed {
    uint256 private _price;
    uint256 private _updatedAt;

    function setPriceData(uint256 price, uint256 updatedAt) external {
        _price = price;
        _updatedAt = updatedAt;
    }

    function getPriceData() external view returns (uint256 price, uint256 updatedAt) {
        return (_price, _updatedAt);
    }
}
