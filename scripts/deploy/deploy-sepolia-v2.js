const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { getDeploymentsDir, getManifestPath } = require("../lib/v2-paths");

const DEPLOYMENTS_DIR = getDeploymentsDir("sepolia-v2");
const ADDRESSES_FILE = getManifestPath("sepolia-v2");
const REPORT_FILE = path.join(DEPLOYMENTS_DIR, "deployment-report.md");

const EXPECTED_CHAIN_ID = 11155111;

/**
 * Deploys the canonical Goldbit V2 protocol stack to Sepolia.
 * AssetVault is intentionally excluded.
 *
 * Required env (Sepolia):
 *   SEPOLIA_RPC_URL, PRIVATE_KEY
 *
 * Optional env (treasury routing — defaults to Hardhat signers 1–5 when unset):
 *   TREASURY_OPS_WALLET, TREASURY_DEV_WALLET, TREASURY_EMERGENCY_WALLET,
 *   TREASURY_INSURANCE_WALLET, TREASURY_GROWTH_WALLET
 */
async function main() {
  if (network.name !== "sepolia") {
    throw new Error(
      `deploy-sepolia-v2.js must run on the sepolia network (got "${network.name}"). ` +
        "Use: npx hardhat run scripts/deploy/deploy-sepolia-v2.js --network sepolia"
    );
  }

  if (!process.env.SEPOLIA_RPC_URL) {
    throw new Error("SEPOLIA_RPC_URL is required for Sepolia deployment.");
  }
  if (!process.env.PRIVATE_KEY) {
    throw new Error("PRIVATE_KEY is required for Sepolia deployment.");
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}; expected ${EXPECTED_CHAIN_ID} (Sepolia).`);
  }

  const signers = await ethers.getSigners();
  const deployer = signers[0];

  const treasuryWallets = resolveTreasuryWallets(signers);

  console.log("Goldbit V2 Sepolia deployment (canonical stack)");
  console.log("Network:", network.name);
  console.log("Chain ID:", chainId);
  console.log("Deployer:", deployer.address);
  console.log("Treasury ops:", treasuryWallets.ops);
  console.log("---");

  const addresses = {};
  const links = [];
  const deployedAt = new Date().toISOString();

  // 1. GoldbitToken
  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const goldbitToken = await GoldbitToken.deploy();
  await goldbitToken.waitForDeployment();
  addresses.GoldbitToken = await goldbitToken.getAddress();
  console.log("GoldbitToken:", addresses.GoldbitToken);

  // 2. EmergencyController
  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergencyController = await EmergencyController.deploy();
  await emergencyController.waitForDeployment();
  addresses.EmergencyController = await emergencyController.getAddress();
  console.log("EmergencyController:", addresses.EmergencyController);

  const ecAddress = addresses.EmergencyController;

  // 3. OracleManagerV2
  const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
  const oracleManagerV2 = await OracleManagerV2.deploy(ecAddress);
  await oracleManagerV2.waitForDeployment();
  addresses.OracleManagerV2 = await oracleManagerV2.getAddress();
  console.log("OracleManagerV2:", addresses.OracleManagerV2);
  links.push({
    contract: "OracleManagerV2",
    parameter: "emergencyController",
    target: "EmergencyController",
    address: ecAddress,
  });

  // 4. RulesEngineV2 + RecoveryCoordinatorV2
  const deployerNonce = await deployer.getNonce();
  const recoveryCoordinatorPredicted = ethers.getCreateAddress({
    from: deployer.address,
    nonce: deployerNonce + 1,
  });

  const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
  const rulesEngineV2 = await RulesEngineV2.deploy(
    addresses.OracleManagerV2,
    ecAddress,
    recoveryCoordinatorPredicted
  );
  await rulesEngineV2.waitForDeployment();
  addresses.RulesEngineV2 = await rulesEngineV2.getAddress();
  console.log("RulesEngineV2:", addresses.RulesEngineV2);

  const RecoveryCoordinatorV2 = await ethers.getContractFactory("RecoveryCoordinatorV2");
  const recoveryCoordinatorV2 = await RecoveryCoordinatorV2.deploy(
    addresses.RulesEngineV2,
    addresses.OracleManagerV2,
    ecAddress
  );
  await recoveryCoordinatorV2.waitForDeployment();
  addresses.RecoveryCoordinatorV2 = await recoveryCoordinatorV2.getAddress();
  console.log("RecoveryCoordinatorV2:", addresses.RecoveryCoordinatorV2);
  links.push(
    {
      contract: "RulesEngineV2",
      parameter: "oracleManager",
      target: "OracleManagerV2",
      address: addresses.OracleManagerV2,
    },
    {
      contract: "RulesEngineV2",
      parameter: "emergencyController",
      target: "EmergencyController",
      address: ecAddress,
    },
    {
      contract: "RulesEngineV2",
      parameter: "recoveryCoordinator",
      target: "RecoveryCoordinatorV2",
      address: addresses.RecoveryCoordinatorV2,
    },
    {
      contract: "RecoveryCoordinatorV2",
      parameter: "rulesEngine",
      target: "RulesEngineV2",
      address: addresses.RulesEngineV2,
    },
    {
      contract: "RecoveryCoordinatorV2",
      parameter: "oracleManager",
      target: "OracleManagerV2",
      address: addresses.OracleManagerV2,
    },
    {
      contract: "RecoveryCoordinatorV2",
      parameter: "emergencyController",
      target: "EmergencyController",
      address: ecAddress,
    }
  );

  // 5. AllocationEngineV2
  const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
  const allocationEngineV2 = await AllocationEngineV2.deploy(ecAddress);
  await allocationEngineV2.waitForDeployment();
  addresses.AllocationEngineV2 = await allocationEngineV2.getAddress();
  console.log("AllocationEngineV2:", addresses.AllocationEngineV2);
  links.push({
    contract: "AllocationEngineV2",
    parameter: "emergencyController",
    target: "EmergencyController",
    address: ecAddress,
  });

  // 6. TreasuryManagerV2
  const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
  const treasuryManagerV2 = await TreasuryManagerV2.deploy(
    treasuryWallets.ops,
    treasuryWallets.dev,
    treasuryWallets.emergency,
    treasuryWallets.insurance,
    treasuryWallets.growth,
    ecAddress
  );
  await treasuryManagerV2.waitForDeployment();
  addresses.TreasuryManagerV2 = await treasuryManagerV2.getAddress();
  console.log("TreasuryManagerV2:", addresses.TreasuryManagerV2);
  links.push({
    contract: "TreasuryManagerV2",
    parameter: "emergencyController",
    target: "EmergencyController",
    address: ecAddress,
  });

  // 7. RewardsManagerV2
  const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
  const rewardsManagerV2 = await RewardsManagerV2.deploy(addresses.GoldbitToken, ecAddress);
  await rewardsManagerV2.waitForDeployment();
  addresses.RewardsManagerV2 = await rewardsManagerV2.getAddress();
  console.log("RewardsManagerV2:", addresses.RewardsManagerV2);
  links.push(
    {
      contract: "RewardsManagerV2",
      parameter: "rewardToken",
      target: "GoldbitToken",
      address: addresses.GoldbitToken,
    },
    {
      contract: "RewardsManagerV2",
      parameter: "emergencyController",
      target: "EmergencyController",
      address: ecAddress,
    }
  );

  // 8. GovernanceV2 + GovernanceExecutorV2
  const govDeployerNonce = await deployer.getNonce();
  const governanceExecutorPredicted = ethers.getCreateAddress({
    from: deployer.address,
    nonce: govDeployerNonce + 1,
  });

  const GovernanceV2 = await ethers.getContractFactory("GovernanceV2");
  const governanceV2 = await GovernanceV2.deploy(ecAddress, governanceExecutorPredicted);
  await governanceV2.waitForDeployment();
  addresses.GovernanceV2 = await governanceV2.getAddress();
  console.log("GovernanceV2:", addresses.GovernanceV2);

  const GovernanceExecutorV2 = await ethers.getContractFactory("GovernanceExecutorV2");
  const governanceExecutorV2 = await GovernanceExecutorV2.deploy(
    addresses.GovernanceV2,
    ecAddress,
    addresses.OracleManagerV2,
    addresses.AllocationEngineV2,
    addresses.TreasuryManagerV2,
    addresses.RulesEngineV2,
    addresses.RewardsManagerV2
  );
  await governanceExecutorV2.waitForDeployment();
  addresses.GovernanceExecutorV2 = await governanceExecutorV2.getAddress();
  console.log("GovernanceExecutorV2:", addresses.GovernanceExecutorV2);
  links.push(
    {
      contract: "GovernanceV2",
      parameter: "emergencyController",
      target: "EmergencyController",
      address: ecAddress,
    },
    {
      contract: "GovernanceV2",
      parameter: "governanceExecutor",
      target: "GovernanceExecutorV2",
      address: addresses.GovernanceExecutorV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "governanceV2",
      target: "GovernanceV2",
      address: addresses.GovernanceV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "oracleManager",
      target: "OracleManagerV2",
      address: addresses.OracleManagerV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "allocationEngine",
      target: "AllocationEngineV2",
      address: addresses.AllocationEngineV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "treasuryManager",
      target: "TreasuryManagerV2",
      address: addresses.TreasuryManagerV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "rulesEngine",
      target: "RulesEngineV2",
      address: addresses.RulesEngineV2,
    },
    {
      contract: "GovernanceExecutorV2",
      parameter: "rewardsManager",
      target: "RewardsManagerV2",
      address: addresses.RewardsManagerV2,
    }
  );

  console.log("---");
  console.log("Validating deployment...");

  const validation = await validateDeploymentV2(addresses, {
    deployer: deployer.address,
    goldbitToken,
    treasuryManagerV2,
    oracleManagerV2,
    rulesEngineV2,
    recoveryCoordinatorV2,
    allocationEngineV2,
    rewardsManagerV2,
    governanceV2,
    governanceExecutorV2,
    emergencyController,
    treasuryWallets,
  });

  const manifest = {
    network: "sepolia",
    chainId: EXPECTED_CHAIN_ID,
    deployedAt,
    deployer: deployer.address,
    ownershipStatus: "pending",
    guardianMultisig: process.env.GUARDIAN_MULTISIG_ADDRESS || null,
    governanceMultisig: process.env.GOVERNANCE_MULTISIG_ADDRESS || null,
    treasuryWallets,
    contracts: addresses,
  };

  fs.mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  fs.writeFileSync(ADDRESSES_FILE, JSON.stringify(manifest, null, 2) + "\n");

  const report = buildReport({
    network: network.name,
    chainId,
    deployer: deployer.address,
    addresses,
    links,
    validation,
    generatedAt: deployedAt,
  });
  fs.writeFileSync(REPORT_FILE, report);

  console.log("Validation passed.");
  console.log("Saved:", ADDRESSES_FILE);
  console.log("Saved:", REPORT_FILE);
  console.log("---");
  console.log("Next step: configure multisigs, then run");
  console.log("  npm run ownership:transfer-v2");
  console.log("  npm run validate:ownership-v2");
}

function resolveTreasuryWallets(signers) {
  const pick = (envKey, signerIndex) => {
    if (process.env[envKey]) {
      return process.env[envKey];
    }
    if (signers[signerIndex]) {
      return signers[signerIndex].address;
    }
    throw new Error(`${envKey} is required when fewer than ${signerIndex + 1} signers are available.`);
  };

  return {
    ops: pick("TREASURY_OPS_WALLET", 1),
    dev: pick("TREASURY_DEV_WALLET", 2),
    emergency: pick("TREASURY_EMERGENCY_WALLET", 3),
    insurance: pick("TREASURY_INSURANCE_WALLET", 4),
    growth: pick("TREASURY_GROWTH_WALLET", 5),
  };
}

async function validateDeploymentV2(addresses, contracts) {
  const results = [];
  const provider = ethers.provider;
  const ec = addresses.EmergencyController;

  const pass = (check, detail) => {
    results.push({ check, status: "PASS", detail: String(detail) });
  };
  const run = async (check, fn) => {
    try {
      const detail = await fn();
      pass(check, detail);
    } catch (error) {
      results.push({ check, status: "FAIL", detail: error.message });
      throw error;
    }
  };

  for (const [name, address] of Object.entries(addresses)) {
    await run(`Bytecode: ${name}`, async () => {
      const code = await provider.getCode(address);
      if (!code || code === "0x") {
        throw new Error(`no bytecode at ${address}`);
      }
      return address;
    });
  }

  await run("GoldbitToken name/symbol", async () => {
    const name = await contracts.goldbitToken.name();
    const symbol = await contracts.goldbitToken.symbol();
    if (name !== "Goldbit" || symbol !== "GBIT") {
      throw new Error(`expected Goldbit/GBIT, got ${name}/${symbol}`);
    }
    return `${name} (${symbol})`;
  });

  await run("RulesEngineV2.oracleManager()", async () => {
    expectAddress(
      await contracts.rulesEngineV2.oracleManager(),
      addresses.OracleManagerV2,
      "RulesEngineV2.oracleManager"
    );
    return addresses.OracleManagerV2;
  });

  await run("RulesEngineV2.recoveryCoordinator()", async () => {
    expectAddress(
      await contracts.rulesEngineV2.recoveryCoordinator(),
      addresses.RecoveryCoordinatorV2,
      "RulesEngineV2.recoveryCoordinator"
    );
    return addresses.RecoveryCoordinatorV2;
  });

  await run("RecoveryCoordinatorV2.rulesEngine()", async () => {
    expectAddress(
      await contracts.recoveryCoordinatorV2.rulesEngine(),
      addresses.RulesEngineV2,
      "RecoveryCoordinatorV2.rulesEngine"
    );
    return addresses.RulesEngineV2;
  });

  await run("GovernanceV2.governanceExecutor()", async () => {
    expectAddress(
      await contracts.governanceV2.governanceExecutor(),
      addresses.GovernanceExecutorV2,
      "GovernanceV2.governanceExecutor"
    );
    return addresses.GovernanceExecutorV2;
  });

  await run("GovernanceExecutorV2.governanceV2()", async () => {
    expectAddress(
      await contracts.governanceExecutorV2.governanceV2(),
      addresses.GovernanceV2,
      "GovernanceExecutorV2.governanceV2"
    );
    return addresses.GovernanceV2;
  });

  await run("EmergencyController initial state", async () => {
    const state = await contracts.emergencyController.currentEmergencyState();
    if (state !== 0n) {
      throw new Error(`expected NORMAL (0), got ${state}`);
    }
    return "NORMAL";
  });

  await run("Pre-migration module owner is deployer", async () => {
    const oracleOwner = await contracts.oracleManagerV2.owner();
    if (oracleOwner.toLowerCase() !== contracts.deployer.toLowerCase()) {
      throw new Error(`expected deployer ${contracts.deployer}, got ${oracleOwner}`);
    }
    return contracts.deployer;
  });

  return results;
}

function expectAddress(actual, expected, label) {
  if (actual.toLowerCase() !== expected.toLowerCase()) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function buildReport({ network, chainId, deployer, addresses, links, validation, generatedAt }) {
  const lines = [
    "# Goldbit V2 Sepolia Deployment Report",
    "",
    "| Field | Value |",
    "|-------|-------|",
    `| Generated | ${generatedAt} |`,
    `| Network | ${network} |`,
    `| Chain ID | ${chainId} |`,
    `| Deployer | ${deployer} |`,
    `| Stack | V2 (canonical) |`,
    `| Manifest | deployments/sepolia-v2/addresses.json |`,
    `| Ownership | pending — run transfer-ownership-v2.js |`,
    "",
    "## Deployed addresses",
    "",
    "| Contract | Address |",
    "|----------|---------|",
  ];

  for (const [name, address] of Object.entries(addresses)) {
    lines.push(`| ${name} | \`${address}\` |`);
  }

  lines.push("", "## Constructor links", "", "| Contract | Parameter | Target | Address |", "|----------|-----------|--------|---------|");
  for (const link of links) {
    lines.push(`| ${link.contract} | ${link.parameter} | ${link.target} | \`${link.address}\` |`);
  }

  lines.push("", "## Validation results", "", "| Check | Status | Detail |", "|-------|--------|--------|");
  for (const row of validation) {
    lines.push(`| ${row.check} | ${row.status} | ${row.detail ?? ""} |`);
  }

  lines.push(
    "",
    "## Summary",
    "",
    "**Deployment validation: PASSED** — immutable links verified. Ownership migration still required.",
    "",
    "## Post-deploy checklist",
    "",
    "1. Set `GUARDIAN_MULTISIG_ADDRESS` and `GOVERNANCE_MULTISIG_ADDRESS` in `.env`",
    "2. Run `npm run ownership:transfer-v2`",
    "3. Run `npm run validate:ownership-v2`",
    "4. Populate `feeds.manifest.json` and register oracle feeds via governance",
    "5. Verify contracts on Etherscan",
    ""
  );

  return lines.join("\n");
}

main().catch((error) => {
  console.error("Sepolia V2 deployment failed:", error);
  process.exitCode = 1;
});
