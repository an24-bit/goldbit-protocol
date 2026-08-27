const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("../../helpers/constants");
const { deployRulesEngineWithCoordinator } = require("../../helpers/deployRecoveryStack");
const { deployGovernanceWithExecutor } = require("../../helpers/deployGovernanceStack");
const { oracleSetDeviation } = require("../../helpers/governanceActions");

const HEARTBEAT = 3600n;
const INCIDENT_REF = ethers.id("INTEGRATION-V2-PAUSE");
const INCIDENT_DESC = "Integration V2 global pause test";

/**
 * Deploys the canonical Goldbit V2 protocol stack for integration tests.
 * AssetVault excluded.
 */
async function deployV2Stack() {
  const [owner, ops, dev, emergencyWallet, insurance, growth] = await ethers.getSigners();

  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const token = await GoldbitToken.deploy();

  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergencyController = await EmergencyController.deploy();
  const ecAddress = await emergencyController.getAddress();

  const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
  const oracle = await OracleManagerV2.deploy(ecAddress);

  const { rules, coordinator } = await deployRulesEngineWithCoordinator(
    await oracle.getAddress(),
    ecAddress,
    owner
  );

  const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
  const allocation = await AllocationEngineV2.deploy(ecAddress);

  const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
  const treasury = await TreasuryManagerV2.deploy(
    ops.address,
    dev.address,
    emergencyWallet.address,
    insurance.address,
    growth.address,
    ecAddress
  );

  const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
  const rewards = await RewardsManagerV2.deploy(await token.getAddress(), ecAddress);

  const { governance, executor: governanceExecutor } = await deployGovernanceWithExecutor(
    ecAddress,
    await oracle.getAddress(),
    await allocation.getAddress(),
    await treasury.getAddress(),
    await rules.getAddress(),
    await rewards.getAddress(),
    owner
  );

  return {
    owner,
    ops,
    dev,
    emergencyWallet,
    insurance,
    growth,
    token,
    emergencyController,
    oracle,
    rules,
    recoveryCoordinator: coordinator,
    allocation,
    treasury,
    rewards,
    governance,
    governanceExecutor,
    governanceNoopAction: oracleSetDeviation(500n),
    ecAddress,
  };
}

/**
 * Registers GOLD on OracleManagerV2 with mock feeds and RulesEngineV2 sleeve.
 */
async function deployOracleRulesStack(initialPrice, highWaterMark, stack) {
  const { oracle, rules, owner } = stack;

  const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
  const primary = await MockPriceFeed.deploy();
  const backup = await MockPriceFeed.deploy();

  await setFeedPrices(primary, backup, initialPrice);

  await oracle.registerAssetFeed(
    ASSET_GOLD,
    await primary.getAddress(),
    await backup.getAddress(),
    HEARTBEAT,
    0
  );

  await rules.registerAsset(ASSET_GOLD, highWaterMark);

  return { ...stack, primary, backup };
}

async function setFeedPrices(primary, backup, price) {
  const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
  await primary.setPriceData(price, now);
  await backup.setPriceData(price, now);
}

async function activateGlobalPause(emergencyController) {
  await emergencyController.activatePause(INCIDENT_REF, INCIDENT_DESC);
}

async function activateGlobalIncidentReview(emergencyController) {
  await activateGlobalPause(emergencyController);
  await emergencyController.startIncidentReview();
}

async function resumeGlobalOperations(emergencyController) {
  const state = await emergencyController.currentEmergencyState();
  if (state === 1n) {
    await emergencyController.startIncidentReview();
  }
  await emergencyController.resumeOperations();
}

module.exports = {
  ASSET_GOLD,
  HEARTBEAT,
  INCIDENT_REF,
  INCIDENT_DESC,
  deployV2Stack,
  deployOracleRulesStack,
  setFeedPrices,
  activateGlobalPause,
  activateGlobalIncidentReview,
  resumeGlobalOperations,
};
