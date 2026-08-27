// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IChainlinkAggregator
 * @notice Minimal Chainlink Data Feed (AggregatorV3) surface for Goldbit adapters.
 */
interface IChainlinkAggregator {
    function decimals() external view returns (uint8);

    function latestRoundData()
        external
        view
        returns (
            int256 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            int256 answeredInRound
        );
}
