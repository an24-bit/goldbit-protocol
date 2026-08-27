/**
 * Deploys Goldbit 10/10 blueprint infrastructure to Sepolia.
 * Links to EXISTING core V2 stack — does not redeploy TreasuryManagerV2 or protocol kernel.
 *
 * Usage: npm run deploy:blueprint-sepolia
 *
 * Required env: SEPOLIA_RPC_URL, PRIVATE_KEY
 * Prerequisite: npm run deploy:sepolia-v2 (core manifest populated)
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { getDeploymentsDir, getManifestPath, REPO_ROOT } = require("../lib/v2-paths");

const EXPECTED_CHAIN_ID = 11155111;
const CORE_MANIFEST = getManifestPath("sepolia-v2");
const BLUEPRINT_MANIFEST = path.join(getDeploymentsDir("sepolia-v2"), "blueprint-addresses.json");
const REPORT_FILE = path.join(getDeploymentsDir("sepolia-v2"), "blueprint-deployment-report.md");

const REQUIRED_CORE = ["EmergencyController", "TreasuryManagerV2", "GoldbitToken"];

function loadJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function assertDeployed(provider, address, label) {
  const code = await provider.getCode(address);
  if (!code || code === "0x") {
    throw new Error(`${label} has no bytecode at ${address}`);
  }
}

async function main() {
  if (network.name !== "sepolia") {
    throw new Error(`Must run on sepolia (got "${network.name}")`);
  }
  if (!process.env.SEPOLIA_RPC_URL) {
    throw new Error("SEPOLIA_RPC_URL is required");
  }
  if (!process.env.PRIVATE_KEY) {
    throw new Error("PRIVATE_KEY is required");
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}; expected ${EXPECTED_CHAIN_ID}`);
  }

  const core = loadJson(CORE_MANIFEST, "Core manifest");
  const coreContracts = core.contracts || {};

  for (const key of REQUIRED_CORE) {
    const addr = coreContracts[key];
    if (!addr || !/^0x[a-fA-F0-9]{40}$/.test(addr)) {
      throw new Error(`Core manifest missing ${key}. Run npm run deploy:sepolia-v2 first.`);
    }
    await assertDeployed(ethers.provider, addr, key);
  }

  const [deployer] = await ethers.getSigners();
  const deployedAt = new Date().toISOString();

  console.log("Goldbit 10/10 Blueprint — Sepolia deployment");
  console.log("Deployer:", deployer.address);
  console.log("TreasuryManagerV2 (existing):", coreContracts.TreasuryManagerV2);
  console.log("---");

  const FeeCollector = await ethers.getContractFactory("FeeCollector");
  const feeCollector = await FeeCollector.deploy(
    coreContracts.EmergencyController,
    coreContracts.TreasuryManagerV2
  );
  await feeCollector.waitForDeployment();
  const feeCollectorAddress = await feeCollector.getAddress();
  console.log("FeeCollector:", feeCollectorAddress);

  const MockStablecoin = await ethers.getContractFactory("MockStablecoin");
  const demoStablecoin = await MockStablecoin.deploy("Goldbit Sepolia Demo USD", "gUSD");
  await demoStablecoin.waitForDeployment();
  const demoStablecoinAddress = await demoStablecoin.getAddress();
  console.log("SepoliaDemoStablecoin (MockStablecoin):", demoStablecoinAddress);

  const ClientPoolLedgerStub = await ethers.getContractFactory("ClientPoolLedgerStub");
  const stub = await ClientPoolLedgerStub.deploy(
    demoStablecoinAddress,
    feeCollectorAddress,
    coreContracts.EmergencyController
  );
  await stub.waitForDeployment();
  const stubAddress = await stub.getAddress();
  console.log("ClientPoolLedgerStub:", stubAddress);

  const authTx = await feeCollector.setAuthorizedCaller(stubAddress, true);
  await authTx.wait();
  console.log("FeeCollector authorized ClientPoolLedgerStub");

  const VestingFactory = await ethers.getContractFactory("VestingFactory");
  const vestingFactory = await VestingFactory.deploy(coreContracts.GoldbitToken);
  await vestingFactory.waitForDeployment();
  const vestingFactoryAddress = await vestingFactory.getAddress();
  console.log("VestingFactory:", vestingFactoryAddress);

  const blueprint = {
    network: "sepolia",
    chainId: EXPECTED_CHAIN_ID,
    deployedAt,
    deployer: deployer.address,
    status: "blueprint-prototype",
    disclaimer:
      "Sepolia infrastructure prototype only. Not a live UK consumer wealth product. Not FCA-authorised.",
    blueprintVersion: "v1.0",
    coreManifest: "deployments/sepolia-v2/addresses.json",
    architectureDoc: "docs/regulatory/Goldbit_10_10_Blueprint.md",
    linkedCore: {
      EmergencyController: coreContracts.EmergencyController,
      TreasuryManagerV2: coreContracts.TreasuryManagerV2,
      GoldbitToken: coreContracts.GoldbitToken,
    },
    contracts: {
      FeeCollector: feeCollectorAddress,
      SepoliaDemoStablecoin: demoStablecoinAddress,
      ClientPoolLedgerStub: stubAddress,
      VestingFactory: vestingFactoryAddress,
    },
    configuration: {
      corporateFeeBps: 50,
      vestingCliffDays: 365,
      vestingLinearYears: 4,
      growthGrantCapGbit: "3500000",
      demoStablecoinNote: "Mock ERC20 for stub demo — not real GBP/USDC",
    },
  };

  fs.writeFileSync(BLUEPRINT_MANIFEST, `${JSON.stringify(blueprint, null, 2)}\n`);

  const report = `# Blueprint Sepolia Deployment Report

**Date:** ${deployedAt}  
**Deployer:** ${deployer.address}  
**Status:** blueprint-prototype (NOT live UK consumer product)

## Deployed modules

| Contract | Address |
|----------|---------|
| FeeCollector | \`${feeCollectorAddress}\` |
| SepoliaDemoStablecoin | \`${demoStablecoinAddress}\` |
| ClientPoolLedgerStub | \`${stubAddress}\` |
| VestingFactory | \`${vestingFactoryAddress}\` |

## Linked core (unchanged)

| Contract | Address |
|----------|---------|
| TreasuryManagerV2 | \`${coreContracts.TreasuryManagerV2}\` |
| EmergencyController | \`${coreContracts.EmergencyController}\` |
| GoldbitToken | \`${coreContracts.GoldbitToken}\` |

## Validate

\`\`\`bash
npm run validate:blueprint-sepolia
\`\`\`

## Demo deposit (test wallet)

1. Mint demo stablecoin to your wallet (owner can mint on MockStablecoin)
2. Approve \`FeeCollector\` for deposit amount
3. Call \`ClientPoolLedgerStub.deposit(grossAmount)\`
4. Call \`TreasuryManagerV2.distributeFees(demoStablecoinAddress)\` to split fees

*See docs/regulatory/Goldbit_10_10_Blueprint.md*
`;

  fs.writeFileSync(REPORT_FILE, report);

  console.log("---");
  console.log("Wrote:", path.relative(REPO_ROOT, BLUEPRINT_MANIFEST));
  console.log("Wrote:", path.relative(REPO_ROOT, REPORT_FILE));
  console.log("Next: npm run validate:blueprint-sepolia");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
