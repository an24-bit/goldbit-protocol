const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const DEPLOYMENTS_DIR = path.join(__dirname, "..", "..", "deployments", "local");
const ADDRESSES_FILE = path.join(DEPLOYMENTS_DIR, "addresses.json");

/**
 * LEGACY — deploys Goldbit V1 contracts to deployments/local/addresses.json.
 * Canonical stack: use scripts/deploy/deploy-local-v2.js (npm run deploy:local-v2).
 * AssetVault is intentionally excluded.
 */
async function main() {
  const [deployer, ops, dev, emergency, insurance, growth] = await ethers.getSigners();

  console.log("Goldbit local deployment");
  console.log("Network:", network.name);
  console.log("Deployer:", deployer.address);
  console.log("---");

  const addresses = {};

  // 1. GoldbitToken
  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const goldbitToken = await GoldbitToken.deploy();
  await goldbitToken.waitForDeployment();
  addresses.GoldbitToken = await goldbitToken.getAddress();
  console.log("GoldbitToken:", addresses.GoldbitToken);

  // 2. TreasuryManager
  const TreasuryManager = await ethers.getContractFactory("TreasuryManager");
  const treasuryManager = await TreasuryManager.deploy(
    ops.address,
    dev.address,
    emergency.address,
    insurance.address,
    growth.address
  );
  await treasuryManager.waitForDeployment();
  addresses.TreasuryManager = await treasuryManager.getAddress();
  console.log("TreasuryManager:", addresses.TreasuryManager);

  // 3. OracleManager
  const OracleManager = await ethers.getContractFactory("OracleManager");
  const oracleManager = await OracleManager.deploy();
  await oracleManager.waitForDeployment();
  addresses.OracleManager = await oracleManager.getAddress();
  console.log("OracleManager:", addresses.OracleManager);

  // 4. RulesEngine (requires OracleManager)
  const RulesEngine = await ethers.getContractFactory("RulesEngine");
  const rulesEngine = await RulesEngine.deploy(addresses.OracleManager);
  await rulesEngine.waitForDeployment();
  addresses.RulesEngine = await rulesEngine.getAddress();
  console.log("RulesEngine:", addresses.RulesEngine);

  // 5. AllocationEngine
  const AllocationEngine = await ethers.getContractFactory("AllocationEngine");
  const allocationEngine = await AllocationEngine.deploy();
  await allocationEngine.waitForDeployment();
  addresses.AllocationEngine = await allocationEngine.getAddress();
  console.log("AllocationEngine:", addresses.AllocationEngine);

  // 6. EmergencyController
  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergencyController = await EmergencyController.deploy();
  await emergencyController.waitForDeployment();
  addresses.EmergencyController = await emergencyController.getAddress();
  console.log("EmergencyController:", addresses.EmergencyController);

  // 7. Governance
  const Governance = await ethers.getContractFactory("Governance");
  const governance = await Governance.deploy();
  await governance.waitForDeployment();
  addresses.Governance = await governance.getAddress();
  console.log("Governance:", addresses.Governance);

  // 8. RewardsManager (requires GoldbitToken)
  const RewardsManager = await ethers.getContractFactory("RewardsManager");
  const rewardsManager = await RewardsManager.deploy(addresses.GoldbitToken);
  await rewardsManager.waitForDeployment();
  addresses.RewardsManager = await rewardsManager.getAddress();
  console.log("RewardsManager:", addresses.RewardsManager);

  console.log("---");
  console.log("Validating deployment...");

  await validateDeployment(addresses, {
    goldbitToken,
    treasuryManager,
    rulesEngine,
    rewardsManager,
    ops,
    dev,
    emergency,
    insurance,
    growth,
  });

  fs.mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  fs.writeFileSync(ADDRESSES_FILE, JSON.stringify(addresses, null, 2) + "\n");

  console.log("Validation passed.");
  console.log("Saved:", ADDRESSES_FILE);
  console.log("---");
  console.log("Deployment complete.");
}

/**
 * Verifies bytecode exists and constructor-linked dependencies match.
 */
async function validateDeployment(addresses, contracts) {
  const provider = ethers.provider;

  for (const [name, address] of Object.entries(addresses)) {
    const code = await provider.getCode(address);
    if (!code || code === "0x") {
      throw new Error(`Contract ${name} has no bytecode at ${address}`);
    }
  }

  const tokenName = await contracts.goldbitToken.name();
  const tokenSymbol = await contracts.goldbitToken.symbol();
  if (tokenName !== "Goldbit" || tokenSymbol !== "GBIT") {
    throw new Error("GoldbitToken name/symbol mismatch");
  }

  expectAddress(
    await contracts.treasuryManager.operationsWallet(),
    contracts.ops.address,
    "TreasuryManager.operationsWallet"
  );
  expectAddress(
    await contracts.treasuryManager.developmentWallet(),
    contracts.dev.address,
    "TreasuryManager.developmentWallet"
  );
  expectAddress(
    await contracts.treasuryManager.emergencyWallet(),
    contracts.emergency.address,
    "TreasuryManager.emergencyWallet"
  );
  expectAddress(
    await contracts.treasuryManager.insuranceWallet(),
    contracts.insurance.address,
    "TreasuryManager.insuranceWallet"
  );
  expectAddress(
    await contracts.treasuryManager.growthWallet(),
    contracts.growth.address,
    "TreasuryManager.growthWallet"
  );

  expectAddress(
    await contracts.rulesEngine.oracleManager(),
    addresses.OracleManager,
    "RulesEngine.oracleManager"
  );

  expectAddress(
    await contracts.rewardsManager.rewardToken(),
    addresses.GoldbitToken,
    "RewardsManager.rewardToken"
  );

  const totalAllocation = await ethers.getContractAt(
    "AllocationEngine",
    addresses.AllocationEngine
  ).then((c) => c.getTotalAllocation());
  if (totalAllocation !== 10000n) {
    throw new Error("AllocationEngine total allocation is not 10000 BPS");
  }

  const emergencyState = await ethers
    .getContractAt("EmergencyController", addresses.EmergencyController)
    .then((c) => c.currentEmergencyState());
  if (emergencyState !== 0n) {
    throw new Error("EmergencyController should start in NORMAL state");
  }

  const timelock = await ethers
    .getContractAt("Governance", addresses.Governance)
    .then((c) => c.timelockDuration());
  if (timelock !== 48n * 3600n) {
    throw new Error("Governance timelock duration mismatch");
  }
}

function expectAddress(actual, expected, label) {
  if (actual.toLowerCase() !== expected.toLowerCase()) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

main().catch((error) => {
  console.error("Deployment failed:", error);
  process.exitCode = 1;
});
