// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IChainlinkAggregator} from "../interfaces/IChainlinkAggregator.sol";

/**
 * @title MockChainlinkAggregator
 * @notice Test-only Chainlink aggregator for Hardhat tests.
 * @dev Not part of the Goldbit protocol.
 */
contract MockChainlinkAggregator is IChainlinkAggregator {
    uint8 private _decimals;

    int256 private _roundId;
    int256 private _answer;
    uint256 private _startedAt;
    uint256 private _updatedAt;
    int256 private _answeredInRound;

    bool private _revertOnRead;

    function setDecimals(uint8 decimals_) external {
        _decimals = decimals_;
    }

    function setRoundData(
        int256 roundId_,
        int256 answer_,
        uint256 startedAt_,
        uint256 updatedAt_,
        int256 answeredInRound_
    ) external {
        _roundId = roundId_;
        _answer = answer_;
        _startedAt = startedAt_;
        _updatedAt = updatedAt_;
        _answeredInRound = answeredInRound_;
    }

    function setRevertOnRead(bool enabled) external {
        _revertOnRead = enabled;
    }

    function decimals() external view returns (uint8) {
        return _decimals;
    }

    function latestRoundData()
        external
        view
        returns (
            int256 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            int256 answeredInRound
        )
    {
        if (_revertOnRead) {
            revert("MOCK_AGGREGATOR_REVERT");
        }

        return (_roundId, _answer, _startedAt, _updatedAt, _answeredInRound);
    }
}
