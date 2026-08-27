// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IEmergencyController} from "./interfaces/IEmergencyController.sol";
import {IGovernanceExecutorV2, ProposalAction} from "./interfaces/IGovernanceExecutorV2.sol";

/**
 * @title IOracleManagerGovernance
 * @notice Oracle admin surface allowlisted for governance execution.
 */
interface IOracleManagerGovernance {
    enum AssetStatus {
        ACTIVE,
        PAUSED
    }

    function registerAssetFeed(
        bytes32 assetId,
        address primaryFeed,
        address backupFeed,
        uint256 heartbeatSeconds,
        AssetStatus initialStatus
    ) external;

    function updatePrimaryFeed(bytes32 assetId, address newPrimaryFeed) external;

    function updateBackupFeed(bytes32 assetId, address newBackupFeed) external;

    function setHeartbeat(bytes32 assetId, uint256 newHeartbeatSeconds) external;

    function setDeviationThreshold(uint256 newThresholdBps) external;
}

/**
 * @title IAllocationEngineGovernance
 * @notice Allocation admin surface allowlisted for governance execution.
 */
interface IAllocationEngineGovernance {
    struct AllocationConfig {
        uint256 goldBps;
        uint256 sovereignBps;
        uint256 usdcBps;
        uint256 cryptoBps;
        uint256 metalsBps;
    }

    function updateAllocation(AllocationConfig calldata newConfig) external;
}

/**
 * @title ITreasuryManagerGovernance
 * @notice Treasury wallet admin surface allowlisted for governance execution.
 */
interface ITreasuryManagerGovernance {
    function setOperationsWallet(address newWallet) external;

    function setDevelopmentWallet(address newWallet) external;

    function setEmergencyWallet(address newWallet) external;

    function setInsuranceWallet(address newWallet) external;

    function setGrowthWallet(address newWallet) external;
}

/**
 * @title IRulesEngineGovernance
 * @notice Rules engine admin surface allowlisted for governance execution.
 */
interface IRulesEngineGovernance {
    function registerAsset(bytes32 assetId, uint256 initialHighWaterMark) external;
}

/**
 * @title IRewardsManagerGovernance
 * @notice Rewards admin surface allowlisted for governance execution.
 */
interface IRewardsManagerGovernance {
    function registerParticipant(
        address wallet,
        uint256 rewardStartTimestamp,
        uint256 rewardEndTimestamp,
        uint256 accrualBasis
    ) external;

    function updateRewardBalance(address wallet, uint256 newBalance) external;

    function expireParticipant(address wallet) external;
}

/**
 * @title IGovernanceV2ExecutorView
 * @notice Governance read surface used for authorization and hash verification.
 */
interface IGovernanceV2ExecutorView {
    function getProposalActionsHash(uint256 proposalId) external view returns (bytes32 actionsHash);
}

/**
 * @title GovernanceExecutorV2
 * @author Goldbit
 * @notice Executes allowlisted, proposal-bound governance actions after timelock.
 * @dev Implements Governance Execution Specification v1.0.
 */
contract GovernanceExecutorV2 is IGovernanceExecutorV2 {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MIN_HEARTBEAT_SECONDS = 60;
    uint256 public constant MAX_HEARTBEAT_SECONDS = 7 days;

    uint8 public constant ORACLE_UPDATE_PRIMARY_V1 = 1;
    uint8 public constant ORACLE_UPDATE_BACKUP_V1 = 2;
    uint8 public constant ORACLE_SET_HEARTBEAT_V1 = 3;
    uint8 public constant ORACLE_SET_DEVIATION_V1 = 4;
    uint8 public constant ALLOCATION_UPDATE_V1 = 5;
    uint8 public constant TREASURY_SET_WALLET_V1 = 6;
    uint8 public constant RULES_REGISTER_ASSET_V1 = 7;
    uint8 public constant ORACLE_REGISTER_ASSET_V1 = 8;
    uint8 public constant REWARDS_REGISTER_PARTICIPANT_V1 = 9;
    uint8 public constant REWARDS_UPDATE_BALANCE_V1 = 10;
    uint8 public constant REWARDS_EXPIRE_PARTICIPANT_V1 = 11;

    address public immutable governanceV2;
    IEmergencyController public immutable emergencyController;
    IOracleManagerGovernance public immutable oracleManager;
    IAllocationEngineGovernance public immutable allocationEngine;
    ITreasuryManagerGovernance public immutable treasuryManager;
    IRulesEngineGovernance public immutable rulesEngine;
    IRewardsManagerGovernance public immutable rewardsManager;

    error ZeroAddress();
    error UnauthorizedGovernanceCaller();
    error ProtocolOperationsPaused();
    error ActionsHashMismatch();
    error UnknownActionType();
    error InvalidContractAddress();
    error InvalidHeartbeatBounds();
    error InvalidDeviationThreshold();
    error InvalidAllocationTotal();
    error InvalidWalletType();
    error InvalidHighWaterMark();
    error InvalidAssetId();
    error DuplicateFeedAddresses();

    event GovernanceExecutorDeployed(
        address indexed governanceV2,
        address indexed emergencyController,
        address indexed executor
    );

    event ActionExecuted(uint256 indexed proposalId, uint8 indexed actionType, address indexed target);

    /**
     * @notice Deploys the governance executor wired to protocol modules.
     */
    constructor(
        address governanceV2_,
        address emergencyController_,
        address oracleManager_,
        address allocationEngine_,
        address treasuryManager_,
        address rulesEngine_,
        address rewardsManager_
    ) {
        if (
            governanceV2_ == address(0) || emergencyController_ == address(0)
                || oracleManager_ == address(0) || allocationEngine_ == address(0)
                || treasuryManager_ == address(0) || rulesEngine_ == address(0)
                || rewardsManager_ == address(0)
        ) {
            revert ZeroAddress();
        }

        governanceV2 = governanceV2_;
        emergencyController = IEmergencyController(emergencyController_);
        oracleManager = IOracleManagerGovernance(oracleManager_);
        allocationEngine = IAllocationEngineGovernance(allocationEngine_);
        treasuryManager = ITreasuryManagerGovernance(treasuryManager_);
        rulesEngine = IRulesEngineGovernance(rulesEngine_);
        rewardsManager = IRewardsManagerGovernance(rewardsManager_);

        emit GovernanceExecutorDeployed(governanceV2_, emergencyController_, address(this));
    }

    /**
     * @inheritdoc IGovernanceExecutorV2
     */
    function executeProposalActions(uint256 proposalId, ProposalAction[] calldata actions) external {
        if (msg.sender != governanceV2) {
            revert UnauthorizedGovernanceCaller();
        }
        _requireOperationsActive();

        bytes32 expectedHash = IGovernanceV2ExecutorView(governanceV2).getProposalActionsHash(proposalId);
        if (keccak256(abi.encode(actions)) != expectedHash) {
            revert ActionsHashMismatch();
        }

        uint256 length = actions.length;
        for (uint256 i = 0; i < length; ++i) {
            _executeAction(proposalId, actions[i]);
        }
    }

    /**
     * @notice Computes the canonical hash for a proposal action set.
     */
    function computeActionsHash(ProposalAction[] calldata actions) external pure returns (bytes32 hash) {
        hash = keccak256(abi.encode(actions));
    }

    function _executeAction(uint256 proposalId, ProposalAction calldata action) internal {
        uint8 actionType = action.actionType;

        if (actionType == ORACLE_UPDATE_PRIMARY_V1) {
            (bytes32 assetId, address newPrimaryFeed) = abi.decode(action.encodedParams, (bytes32, address));
            _requireContractAddress(newPrimaryFeed);
            oracleManager.updatePrimaryFeed(assetId, newPrimaryFeed);
            emit ActionExecuted(proposalId, actionType, address(oracleManager));
            return;
        }

        if (actionType == ORACLE_UPDATE_BACKUP_V1) {
            (bytes32 assetId, address newBackupFeed) = abi.decode(action.encodedParams, (bytes32, address));
            _requireContractAddress(newBackupFeed);
            oracleManager.updateBackupFeed(assetId, newBackupFeed);
            emit ActionExecuted(proposalId, actionType, address(oracleManager));
            return;
        }

        if (actionType == ORACLE_SET_HEARTBEAT_V1) {
            (bytes32 assetId, uint256 heartbeatSeconds) = abi.decode(action.encodedParams, (bytes32, uint256));
            if (heartbeatSeconds < MIN_HEARTBEAT_SECONDS || heartbeatSeconds > MAX_HEARTBEAT_SECONDS) {
                revert InvalidHeartbeatBounds();
            }
            oracleManager.setHeartbeat(assetId, heartbeatSeconds);
            emit ActionExecuted(proposalId, actionType, address(oracleManager));
            return;
        }

        if (actionType == ORACLE_SET_DEVIATION_V1) {
            uint256 thresholdBps = abi.decode(action.encodedParams, (uint256));
            if (thresholdBps > BPS_DENOMINATOR) {
                revert InvalidDeviationThreshold();
            }
            oracleManager.setDeviationThreshold(thresholdBps);
            emit ActionExecuted(proposalId, actionType, address(oracleManager));
            return;
        }

        if (actionType == ALLOCATION_UPDATE_V1) {
            IAllocationEngineGovernance.AllocationConfig memory config =
                abi.decode(action.encodedParams, (IAllocationEngineGovernance.AllocationConfig));
            if (
                config.goldBps + config.sovereignBps + config.usdcBps + config.cryptoBps + config.metalsBps
                    != BPS_DENOMINATOR
            ) {
                revert InvalidAllocationTotal();
            }
            allocationEngine.updateAllocation(config);
            emit ActionExecuted(proposalId, actionType, address(allocationEngine));
            return;
        }

        if (actionType == TREASURY_SET_WALLET_V1) {
            (uint8 walletType, address newWallet) = abi.decode(action.encodedParams, (uint8, address));
            if (newWallet == address(0)) {
                revert InvalidContractAddress();
            }
            _setTreasuryWallet(walletType, newWallet);
            emit ActionExecuted(proposalId, actionType, address(treasuryManager));
            return;
        }

        if (actionType == RULES_REGISTER_ASSET_V1) {
            (bytes32 assetId, uint256 initialHighWaterMark) =
                abi.decode(action.encodedParams, (bytes32, uint256));
            if (assetId == bytes32(0) || initialHighWaterMark == 0) {
                revert InvalidHighWaterMark();
            }
            rulesEngine.registerAsset(assetId, initialHighWaterMark);
            emit ActionExecuted(proposalId, actionType, address(rulesEngine));
            return;
        }

        if (actionType == ORACLE_REGISTER_ASSET_V1) {
            (
                bytes32 assetId,
                address primaryFeed,
                address backupFeed,
                uint256 heartbeatSeconds,
                IOracleManagerGovernance.AssetStatus initialStatus
            ) = abi.decode(
                action.encodedParams,
                (bytes32, address, address, uint256, IOracleManagerGovernance.AssetStatus)
            );
            if (assetId == bytes32(0)) {
                revert InvalidAssetId();
            }
            if (primaryFeed == backupFeed) {
                revert DuplicateFeedAddresses();
            }
            if (heartbeatSeconds < MIN_HEARTBEAT_SECONDS || heartbeatSeconds > MAX_HEARTBEAT_SECONDS) {
                revert InvalidHeartbeatBounds();
            }
            _requireContractAddress(primaryFeed);
            _requireContractAddress(backupFeed);
            oracleManager.registerAssetFeed(
                assetId, primaryFeed, backupFeed, heartbeatSeconds, initialStatus
            );
            emit ActionExecuted(proposalId, actionType, address(oracleManager));
            return;
        }

        if (actionType == REWARDS_REGISTER_PARTICIPANT_V1) {
            (address wallet, uint256 rewardStartTimestamp, uint256 rewardEndTimestamp, uint256 accrualBasis) =
                abi.decode(action.encodedParams, (address, uint256, uint256, uint256));
            if (wallet == address(0)) {
                revert InvalidContractAddress();
            }
            rewardsManager.registerParticipant(
                wallet, rewardStartTimestamp, rewardEndTimestamp, accrualBasis
            );
            emit ActionExecuted(proposalId, actionType, address(rewardsManager));
            return;
        }

        if (actionType == REWARDS_UPDATE_BALANCE_V1) {
            (address wallet, uint256 newBalance) = abi.decode(action.encodedParams, (address, uint256));
            if (wallet == address(0)) {
                revert InvalidContractAddress();
            }
            rewardsManager.updateRewardBalance(wallet, newBalance);
            emit ActionExecuted(proposalId, actionType, address(rewardsManager));
            return;
        }

        if (actionType == REWARDS_EXPIRE_PARTICIPANT_V1) {
            address wallet = abi.decode(action.encodedParams, (address));
            if (wallet == address(0)) {
                revert InvalidContractAddress();
            }
            rewardsManager.expireParticipant(wallet);
            emit ActionExecuted(proposalId, actionType, address(rewardsManager));
            return;
        }

        revert UnknownActionType();
    }

    function _setTreasuryWallet(uint8 walletType, address newWallet) internal {
        if (walletType == 0) {
            treasuryManager.setOperationsWallet(newWallet);
            return;
        }
        if (walletType == 1) {
            treasuryManager.setDevelopmentWallet(newWallet);
            return;
        }
        if (walletType == 2) {
            treasuryManager.setEmergencyWallet(newWallet);
            return;
        }
        if (walletType == 3) {
            treasuryManager.setInsuranceWallet(newWallet);
            return;
        }
        if (walletType == 4) {
            treasuryManager.setGrowthWallet(newWallet);
            return;
        }
        revert InvalidWalletType();
    }

    function _requireContractAddress(address target) internal view {
        if (target == address(0) || target.code.length == 0) {
            revert InvalidContractAddress();
        }
    }

    function _requireOperationsActive() internal view {
        if (!emergencyController.isNormal()) {
            revert ProtocolOperationsPaused();
        }
    }
}
