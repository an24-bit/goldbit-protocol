/**
 * STEP 53 — Sepolia alignment: redeploy STEP 52 RewardsManagerV2 + governance pair.
 * Retains all other V2 contracts. Updates deployments/sepolia-v2/addresses.json.
 *
 * Usage: npm run deploy:align-sepolia-step53
 */
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { loadManifest, validateImmutableLinks, manifestIsDeployed } = require("../lib/v2-ownership");
const { getDeploymentsDir, getManifestPath } = require("../lib/v2-paths");

const EXPECTED_CHAIN_ID = 11155111;
const DEPLOYMENTS_DIR = getDeploymentsDir("sepolia-v2");
const ADDRESSES_FILE = getManifestPath("sepolia-v2");
const TX_LOG_FILE = path.join(DEPLOYMENTS_DIR, "step53-alignment-txs.json");

const RETAINED_CONTRACTS = [
  "GoldbitToken",
  "EmergencyController",
  "OracleManagerV2",
  "RulesEngineV2",
  "RecoveryCoordinatorV2",
  "AllocationEngineV2",
  "TreasuryManagerV2",
];

async function main() {
  if (network.name !== "sepolia") {
    throw new Error(`align-sepolia-step53.js requires sepolia network (got "${network.name}")`);
  }
  if (!process.env.SEPOLIA_RPC_URL) {
    throw new Error("SEPOLIA_RPC_URL is required.");
  }
  if (!process.env.PRIVATE_KEY) {
    throw new Error("PRIVATE_KEY is required.");
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}; expected ${EXPECTED_CHAIN_ID}.`);
  }

  const [deployer] = await ethers.getSigners();
  const { manifest, contracts: previous, filePath } = loadManifest("sepolia-v2");

  if (!manifestIsDeployed(previous)) {
    throw new Error(`Incomplete manifest at ${filePath}`);
  }

  console.log("STEP 53 — Sepolia alignment (STEP 52 contracts)");
  console.log("Deployer:", deployer.address);
  console.log("Retaining:", RETAINED_CONTRACTS.join(", "));
  console.log("---");

  const alignedAt = new Date().toISOString();
  const txLog = {
    step: "STEP53",
    network: "sepolia",
    chainId: EXPECTED_CHAIN_ID,
    alignedAt,
    deployer: deployer.address,
    previous,
    transactions: [],
  };

  const ecAddress = previous.EmergencyController;

  // 1. RewardsManagerV2 (STEP 52)
  const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
  const rewardsManagerV2 = await RewardsManagerV2.deploy(previous.GoldbitToken, ecAddress);
  await rewardsManagerV2.waitForDeployment();
  const rewardsAddress = await rewardsManagerV2.getAddress();
  console.log("RewardsManagerV2 (new):", rewardsAddress);
  txLog.transactions.push({
    name: "RewardsManagerV2",
    address: rewardsAddress,
    deploymentTx: rewardsManagerV2.deploymentTransaction()?.hash || null,
  });

  // 2. GovernanceV2 + GovernanceExecutorV2 (STEP 52 executor with rewardsManager)
  const govNonce = await deployer.getNonce();
  const executorPredicted = ethers.getCreateAddress({
    from: deployer.address,
    nonce: govNonce + 1,
  });

  const GovernanceV2 = await ethers.getContractFactory("GovernanceV2");
  const governanceV2 = await GovernanceV2.deploy(ecAddress, executorPredicted);
  await governanceV2.waitForDeployment();
  const governanceAddress = await governanceV2.getAddress();
  console.log("GovernanceV2 (new):", governanceAddress);
  txLog.transactions.push({
    name: "GovernanceV2",
    address: governanceAddress,
    deploymentTx: governanceV2.deploymentTransaction()?.hash || null,
  });

  const GovernanceExecutorV2 = await ethers.getContractFactory("GovernanceExecutorV2");
  const governanceExecutorV2 = await GovernanceExecutorV2.deploy(
    governanceAddress,
    ecAddress,
    previous.OracleManagerV2,
    previous.AllocationEngineV2,
    previous.TreasuryManagerV2,
    previous.RulesEngineV2,
    rewardsAddress
  );
  await governanceExecutorV2.waitForDeployment();
  const executorAddress = await governanceExecutorV2.getAddress();
  console.log("GovernanceExecutorV2 (new):", executorAddress);

  if (executorAddress.toLowerCase() !== executorPredicted.toLowerCase()) {
    throw new Error(`Executor address mismatch: predicted ${executorPredicted}, got ${executorAddress}`);
  }

  txLog.transactions.push({
    name: "GovernanceExecutorV2",
    address: executorAddress,
    deploymentTx: governanceExecutorV2.deploymentTransaction()?.hash || null,
  });

  const contracts = {
    GoldbitToken: previous.GoldbitToken,
    EmergencyController: previous.EmergencyController,
    OracleManagerV2: previous.OracleManagerV2,
    RulesEngineV2: previous.RulesEngineV2,
    RecoveryCoordinatorV2: previous.RecoveryCoordinatorV2,
    AllocationEngineV2: previous.AllocationEngineV2,
    TreasuryManagerV2: previous.TreasuryManagerV2,
    RewardsManagerV2: rewardsAddress,
    GovernanceV2: governanceAddress,
    GovernanceExecutorV2: executorAddress,
  };

  console.log("---");
  console.log("Validating immutable links...");

  const linkChecks = await validateImmutableLinks(contracts);
  const failedLinks = linkChecks.filter((c) => !c.ok);
  if (failedLinks.length > 0) {
    throw new Error(`Link validation failed: ${JSON.stringify(failedLinks)}`);
  }
  for (const check of linkChecks) {
    console.log(`  PASS ${check.name}`);
  }

  const block = await ethers.provider.getBlock("latest");
  txLog.blockNumber = block?.number ?? null;

  const updatedManifest = {
    ...manifest,
    deployedAt: manifest.deployedAt,
    step53AlignedAt: alignedAt,
    sourceVersion: "step52",
    ownershipStatus: manifest.ownershipStatus || "pending",
    deprecated: {
      ...(manifest.deprecated || {}),
      step51: {
        RewardsManagerV2: previous.RewardsManagerV2,
        GovernanceV2: previous.GovernanceV2,
        GovernanceExecutorV2: previous.GovernanceExecutorV2,
        retiredAt: alignedAt,
      },
    },
    contracts,
  };

  fs.mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  fs.writeFileSync(ADDRESSES_FILE, JSON.stringify(updatedManifest, null, 2) + "\n");
  fs.writeFileSync(TX_LOG_FILE, JSON.stringify(txLog, null, 2) + "\n");

  console.log("---");
  console.log("Alignment complete.");
  console.log("Updated:", ADDRESSES_FILE);
  console.log("Tx log:", TX_LOG_FILE);
  console.log("Next:");
  console.log("  npm run validate:protocol-sepolia-v2");
  console.log("  npm run validate:e2e-sepolia-v2");
  console.log("  npm run verify:sepolia-step53");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
