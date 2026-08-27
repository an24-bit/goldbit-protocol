const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const DEPLOYMENTS_DIR = path.join(__dirname, "..", "..", "deployments", "local-v2");
const ADDRESSES_FILE = path.join(DEPLOYMENTS_DIR, "addresses.json");
const REPORT_FILE = path.join(DEPLOYMENTS_DIR, "deployment-report.md");

/**
 * Deploys the canonical Goldbit V2 protocol stack locally.
 * AssetVault is intentionally excluded.
 */
async function main() {
  const [deployer, ops, dev, emergencyWallet, insurance, growth] = await ethers.getSigners();

  console.log("Goldbit V2 local deployment (canonical stack)");
  console.log("Network:", network.name);
  console.log("Deployer:", deployer.address);
  console.log("---");

  const addresses = {};
  const links = [];

  // 1. GoldbitToken
  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const goldbitToken = await GoldbitToken.deploy();
  await goldbitToken.waitForDeployment();
  addresses.GoldbitToken = await goldbitToken.getAddress();
  console.log("GoldbitToken:", addresses.GoldbitToken);

  // 2. EmergencyController (shared by all V2 operational modules)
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

  // 4. RulesEngineV2 + RecoveryCoordinatorV2 (reciprocal immutable wiring)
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
    ops.address,
    dev.address,
    emergencyWallet.address,
    insurance.address,
    growth.address,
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
    }
  );

  console.log("---");
  console.log("Validating deployment...");

  const validation = await validateDeploymentV2(addresses, {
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
    ops,
    dev,
    emergencyWallet,
    insurance,
    growth,
  });

  fs.mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  fs.writeFileSync(ADDRESSES_FILE, JSON.stringify(addresses, null, 2) + "\n");

  const report = buildReport({
    network: network.name,
    deployer: deployer.address,
    addresses,
    links,
    validation,
    generatedAt: new Date().toISOString(),
  });
  fs.writeFileSync(REPORT_FILE, report);

  console.log("Validation passed.");
  console.log("Saved:", ADDRESSES_FILE);
  console.log("Saved:", REPORT_FILE);
  console.log("---");
  console.log("V2 deployment complete.");
}

/**
 * @returns {Array<{ check: string, status: string, detail?: string }>}
 */
async function validateDeploymentV2(addresses, contracts) {
  const results = [];
  const provider = ethers.provider;
  const ec = addresses.EmergencyController;

  const pass = (check, detail) => {
    results.push({ check, status: "PASS", detail });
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

  await run("OracleManagerV2.emergencyController()", async () => {
    expectAddress(await contracts.oracleManagerV2.emergencyController(), ec, "OracleManagerV2.emergencyController");
    return ec;
  });

  await run("RulesEngineV2.emergencyController()", async () => {
    expectAddress(await contracts.rulesEngineV2.emergencyController(), ec, "RulesEngineV2.emergencyController");
    return ec;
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

  await run("AllocationEngineV2.emergencyController()", async () => {
    expectAddress(
      await contracts.allocationEngineV2.emergencyController(),
      ec,
      "AllocationEngineV2.emergencyController"
    );
    return ec;
  });

  await run("TreasuryManagerV2.emergencyController()", async () => {
    expectAddress(
      await contracts.treasuryManagerV2.emergencyController(),
      ec,
      "TreasuryManagerV2.emergencyController"
    );
    return ec;
  });

  await run("RewardsManagerV2.emergencyController()", async () => {
    expectAddress(
      await contracts.rewardsManagerV2.emergencyController(),
      ec,
      "RewardsManagerV2.emergencyController"
    );
    return ec;
  });

  await run("GovernanceV2.emergencyController()", async () => {
    expectAddress(await contracts.governanceV2.emergencyController(), ec, "GovernanceV2.emergencyController");
    return ec;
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

  await run("TreasuryManagerV2 routing wallets", async () => {
    expectAddress(await contracts.treasuryManagerV2.operationsWallet(), contracts.ops.address, "operationsWallet");
    expectAddress(await contracts.treasuryManagerV2.developmentWallet(), contracts.dev.address, "developmentWallet");
    expectAddress(
      await contracts.treasuryManagerV2.emergencyWallet(),
      contracts.emergencyWallet.address,
      "emergencyWallet"
    );
    expectAddress(await contracts.treasuryManagerV2.insuranceWallet(), contracts.insurance.address, "insuranceWallet");
    expectAddress(await contracts.treasuryManagerV2.growthWallet(), contracts.growth.address, "growthWallet");
    return "5 wallets configured";
  });

  await run("RewardsManagerV2.rewardToken()", async () => {
    expectAddress(await contracts.rewardsManagerV2.rewardToken(), addresses.GoldbitToken, "RewardsManagerV2.rewardToken");
    return addresses.GoldbitToken;
  });

  await run("AllocationEngineV2 total allocation", async () => {
    const total = await contracts.allocationEngineV2.getTotalAllocation();
    if (total !== 10000n) {
      throw new Error(`expected 10000 BPS, got ${total}`);
    }
    return "10000 BPS";
  });

  await run("EmergencyController initial state", async () => {
    const state = await contracts.emergencyController.currentEmergencyState();
    if (state !== 0n) {
      throw new Error(`expected NORMAL (0), got ${state}`);
    }
    const normal = await contracts.emergencyController.isNormal();
    if (!normal) {
      throw new Error("isNormal() should be true at deploy");
    }
    return "NORMAL";
  });

  await run("GovernanceV2 timelock duration", async () => {
    const timelock = await contracts.governanceV2.timelockDuration();
    if (timelock !== 48n * 3600n) {
      throw new Error(`expected 48h, got ${timelock}`);
    }
    return "172800 seconds (48h)";
  });

  return results;
}

function expectAddress(actual, expected, label) {
  if (actual.toLowerCase() !== expected.toLowerCase()) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function buildReport({ network, deployer, addresses, links, validation, generatedAt }) {
  const lines = [
    "# Goldbit V2 Local Deployment Report",
    "",
    "| Field | Value |",
    "|-------|-------|",
    `| Generated | ${generatedAt} |`,
    `| Network | ${network} |`,
    `| Deployer | ${deployer} |`,
    `| Stack | V2 (canonical) |`,
    `| Manifest | deployments/local-v2/addresses.json |`,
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

  const allPass = validation.every((r) => r.status === "PASS");
  lines.push(
    "",
    "## Summary",
    "",
    allPass
      ? "**Deployment validation: PASSED** — all immutable links and smoke checks succeeded."
      : "**Deployment validation: FAILED** — see failed rows above.",
    "",
    "> Legacy V1 addresses remain at `deployments/local/addresses.json` (deploy via `npm run deploy:local`).",
    ""
  );

  return lines.join("\n");
}

main().catch((error) => {
  console.error("V2 deployment failed:", error);
  process.exitCode = 1;
});
