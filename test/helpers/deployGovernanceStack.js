const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./constants");
const { oracleSetDeviation } = require("./governanceActions");

const HEARTBEAT = 3600n;

/**
 * Deploys a governance test harness with executor-owned modules.
 */
async function deployGovernanceTestHarness(owner) {
  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergency = await EmergencyController.deploy();

  const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
  const primary = await MockPriceFeed.deploy();
  const backup = await MockPriceFeed.deploy();
  const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
  await primary.setPriceData(1n, now);
  await backup.setPriceData(1n, now);

  const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
  const oracle = await OracleManagerV2.deploy(await emergency.getAddress());
  await oracle.registerAssetFeed(
    ASSET_GOLD,
    await primary.getAddress(),
    await backup.getAddress(),
    HEARTBEAT,
    0
  );

  const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
  const allocation = await AllocationEngineV2.deploy(await emergency.getAddress());

  const signers = await ethers.getSigners();
  const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
  const treasury = await TreasuryManagerV2.deploy(
    signers[1].address,
    signers[2].address,
    signers[3].address,
    signers[4].address,
    signers[5].address,
    await emergency.getAddress()
  );

  const coordinatorAddr = ethers.getCreateAddress({
    from: owner.address,
    nonce: (await owner.getNonce()) + 6,
  });
  const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
  const rules = await RulesEngineV2.deploy(
    await oracle.getAddress(),
    await emergency.getAddress(),
    coordinatorAddr
  );

  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const token = await GoldbitToken.deploy();
  const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
  const rewards = await RewardsManagerV2.deploy(
    await token.getAddress(),
    await emergency.getAddress()
  );

  const { governance, executor } = await deployGovernanceWithExecutor(
    await emergency.getAddress(),
    await oracle.getAddress(),
    await allocation.getAddress(),
    await treasury.getAddress(),
    await rules.getAddress(),
    await rewards.getAddress(),
    owner
  );

  await transferModuleOwnershipToExecutor(
    [oracle, allocation, treasury, rules, rewards],
    executor,
    owner
  );

  return {
    emergency,
    oracle,
    allocation,
    treasury,
    rules,
    governance,
    executor,
    noopAction: oracleSetDeviation(500n),
  };
}

/**
 * Deploys GovernanceV2 and GovernanceExecutorV2 with CREATE-address prediction.
 */
async function deployGovernanceWithExecutor(
  emergencyAddress,
  oracleAddress,
  allocationAddress,
  treasuryAddress,
  rulesAddress,
  rewardsAddress,
  deployer
) {
  const from = deployer.address;
  const nonce = await deployer.getNonce();
  const executorAddress = ethers.getCreateAddress({ from, nonce: nonce + 1 });

  const GovernanceV2 = await ethers.getContractFactory("GovernanceV2");
  const governance = await GovernanceV2.deploy(emergencyAddress, executorAddress);

  const GovernanceExecutorV2 = await ethers.getContractFactory("GovernanceExecutorV2");
  const executor = await GovernanceExecutorV2.deploy(
    await governance.getAddress(),
    emergencyAddress,
    oracleAddress,
    allocationAddress,
    treasuryAddress,
    rulesAddress,
    rewardsAddress
  );

  return { governance, executor };
}

/**
 * Transfers module ownership to GovernanceExecutorV2 for allowlisted admin calls.
 */
async function transferModuleOwnershipToExecutor(modules, executor, owner) {
  const executorAddress = await executor.getAddress();
  for (const module of modules) {
    await module.connect(owner).transferOwnership(executorAddress);
  }
}

module.exports = {
  deployGovernanceTestHarness,
  deployGovernanceWithExecutor,
  transferModuleOwnershipToExecutor,
};
