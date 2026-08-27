const { ethers } = require("hardhat");

const ACTION = {
  ORACLE_UPDATE_PRIMARY_V1: 1,
  ORACLE_UPDATE_BACKUP_V1: 2,
  ORACLE_SET_HEARTBEAT_V1: 3,
  ORACLE_SET_DEVIATION_V1: 4,
  ALLOCATION_UPDATE_V1: 5,
  TREASURY_SET_WALLET_V1: 6,
  RULES_REGISTER_ASSET_V1: 7,
  ORACLE_REGISTER_ASSET_V1: 8,
  REWARDS_REGISTER_PARTICIPANT_V1: 9,
  REWARDS_UPDATE_BALANCE_V1: 10,
  REWARDS_EXPIRE_PARTICIPANT_V1: 11,
};

function encodeActions(actions) {
  return ethers.AbiCoder.defaultAbiCoder().encode(
    ["tuple(uint8 actionType, bytes encodedParams)[]"],
    [
      actions.map((action) => [
        action.actionType,
        action.encodedParams,
      ]),
    ]
  );
}

function actionsHash(actions) {
  return ethers.keccak256(encodeActions(actions));
}

function oracleUpdatePrimary(assetId, feed) {
  return {
    actionType: ACTION.ORACLE_UPDATE_PRIMARY_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "address"],
      [assetId, feed]
    ),
  };
}

function oracleUpdateBackup(assetId, feed) {
  return {
    actionType: ACTION.ORACLE_UPDATE_BACKUP_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "address"],
      [assetId, feed]
    ),
  };
}

function oracleSetHeartbeat(assetId, heartbeatSeconds) {
  return {
    actionType: ACTION.ORACLE_SET_HEARTBEAT_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "uint256"],
      [assetId, heartbeatSeconds]
    ),
  };
}

function oracleSetDeviation(thresholdBps) {
  return {
    actionType: ACTION.ORACLE_SET_DEVIATION_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(["uint256"], [thresholdBps]),
  };
}

function allocationUpdate(config) {
  return {
    actionType: ACTION.ALLOCATION_UPDATE_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["tuple(uint256 goldBps,uint256 sovereignBps,uint256 usdcBps,uint256 cryptoBps,uint256 metalsBps)"],
      [[config.goldBps, config.sovereignBps, config.usdcBps, config.cryptoBps, config.metalsBps]]
    ),
  };
}

function treasurySetWallet(walletType, wallet) {
  return {
    actionType: ACTION.TREASURY_SET_WALLET_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["uint8", "address"],
      [walletType, wallet]
    ),
  };
}

function rulesRegisterAsset(assetId, highWaterMark) {
  return {
    actionType: ACTION.RULES_REGISTER_ASSET_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "uint256"],
      [assetId, highWaterMark]
    ),
  };
}

function oracleRegisterAsset(assetId, primaryFeed, backupFeed, heartbeatSeconds, initialStatus = 0) {
  return {
    actionType: ACTION.ORACLE_REGISTER_ASSET_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["bytes32", "address", "address", "uint256", "uint8"],
      [assetId, primaryFeed, backupFeed, heartbeatSeconds, initialStatus]
    ),
  };
}

function rewardsRegisterParticipant(wallet, rewardStartTimestamp, rewardEndTimestamp, accrualBasis) {
  return {
    actionType: ACTION.REWARDS_REGISTER_PARTICIPANT_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["address", "uint256", "uint256", "uint256"],
      [wallet, rewardStartTimestamp, rewardEndTimestamp, accrualBasis]
    ),
  };
}

function rewardsUpdateBalance(wallet, newBalance) {
  return {
    actionType: ACTION.REWARDS_UPDATE_BALANCE_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
      ["address", "uint256"],
      [wallet, newBalance]
    ),
  };
}

function rewardsExpireParticipant(wallet) {
  return {
    actionType: ACTION.REWARDS_EXPIRE_PARTICIPANT_V1,
    encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(["address"], [wallet]),
  };
}

module.exports = {
  ACTION,
  encodeActions,
  actionsHash,
  oracleUpdatePrimary,
  oracleUpdateBackup,
  oracleSetHeartbeat,
  oracleSetDeviation,
  allocationUpdate,
  treasurySetWallet,
  rulesRegisterAsset,
  oracleRegisterAsset,
  rewardsRegisterParticipant,
  rewardsUpdateBalance,
  rewardsExpireParticipant,
};
