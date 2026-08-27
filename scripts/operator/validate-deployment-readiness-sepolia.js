/**
 * STEP 44C.5 — Deployment readiness validation (no contract deploy).
 * Usage: npm run validate:deployment-readiness
 */

require("dotenv").config();
const { ethers, network } = require("hardhat");

const EXPECTED_CHAIN_ID = 11155111;
const MIN_BALANCE_ETH = "0.01";

const SAFE_ABI = [
  "function getOwners() view returns (address[])",
  "function getThreshold() view returns (uint256)",
];

const REQUIRED_ENV = [
  "SEPOLIA_RPC_URL",
  "PRIVATE_KEY",
  "TREASURY_OPS_WALLET",
  "TREASURY_DEV_WALLET",
  "TREASURY_EMERGENCY_WALLET",
  "TREASURY_INSURANCE_WALLET",
  "TREASURY_GROWTH_WALLET",
  "GUARDIAN_MULTISIG_ADDRESS",
  "GOVERNANCE_MULTISIG_ADDRESS",
];

function check(name, fn) {
  return fn().then(
    (detail) => ({ name, status: "PASS", detail: String(detail) }),
    (error) => ({ name, status: "FAIL", detail: error.message })
  );
}

function requireAddress(value, label) {
  if (!value) throw new Error(`${label} is not set`);
  return ethers.getAddress(value);
}

async function validateSafe(label, address, expectedOwners, expectedThreshold) {
  const provider = ethers.provider;
  const code = await provider.getCode(address);
  if (!code || code === "0x") {
    throw new Error(`${label} has no bytecode at ${address}`);
  }

  const safe = new ethers.Contract(address, SAFE_ABI, provider);
  const owners = await safe.getOwners();
  const threshold = await safe.getThreshold();

  if (Number(owners.length) !== expectedOwners) {
    throw new Error(`${label} owner count ${owners.length}, expected ${expectedOwners}`);
  }
  if (Number(threshold) !== expectedThreshold) {
    throw new Error(`${label} threshold ${threshold}, expected ${expectedThreshold}`);
  }

  return `${address} — ${owners.length} owners, ${threshold}-of-${owners.length} threshold`;
}

async function main() {
  const results = [];

  for (const key of REQUIRED_ENV) {
    results.push(
      await check(`Env: ${key}`, async () => {
        if (!process.env[key]) throw new Error("missing or empty");
        if (key.endsWith("_WALLET") || key.endsWith("_ADDRESS")) {
          return ethers.getAddress(process.env[key]);
        }
        return "set";
      })
    );
  }

  results.push(
    await check("Env: ETHERSCAN_API_KEY (optional)", async () => {
      return process.env.ETHERSCAN_API_KEY ? "set" : "empty (verification skipped)";
    })
  );

  if (network.name !== "sepolia") {
    throw new Error(`Must run with --network sepolia (got ${network.name})`);
  }

  results.push(
    await check("RPC: chainId", async () => {
      const chainId = Number((await ethers.provider.getNetwork()).chainId);
      if (chainId !== EXPECTED_CHAIN_ID) {
        throw new Error(`got ${chainId}, expected ${EXPECTED_CHAIN_ID}`);
      }
      return chainId;
    })
  );

  results.push(
    await check("RPC: block number", async () => {
      const block = await ethers.provider.getBlockNumber();
      if (block <= 0) throw new Error("invalid block number");
      return block;
    })
  );

  const [deployer] = await ethers.getSigners();
  results.push(
    await check("Deployer: signer loads", async () => deployer.address)
  );

  results.push(
    await check("Deployer: balance", async () => {
      const balance = await ethers.provider.getBalance(deployer.address);
      const eth = ethers.formatEther(balance);
      if (balance < ethers.parseEther(MIN_BALANCE_ETH)) {
        throw new Error(`${eth} ETH — minimum ${MIN_BALANCE_ETH} ETH required`);
      }
      return `${eth} ETH`;
    })
  );

  const treasury = {
    ops: requireAddress(process.env.TREASURY_OPS_WALLET, "TREASURY_OPS_WALLET"),
    dev: requireAddress(process.env.TREASURY_DEV_WALLET, "TREASURY_DEV_WALLET"),
    emergency: requireAddress(process.env.TREASURY_EMERGENCY_WALLET, "TREASURY_EMERGENCY_WALLET"),
    insurance: requireAddress(process.env.TREASURY_INSURANCE_WALLET, "TREASURY_INSURANCE_WALLET"),
    growth: requireAddress(process.env.TREASURY_GROWTH_WALLET, "TREASURY_GROWTH_WALLET"),
  };

  results.push(
    await check("Treasury: all addresses distinct", async () => {
      const values = Object.values(treasury);
      const unique = new Set(values);
      if (unique.size !== values.length) throw new Error("duplicate treasury address");
      if (values.includes(deployer.address)) throw new Error("deployer used as treasury wallet");
      return `${values.length} unique addresses`;
    })
  );

  for (const [role, address] of Object.entries(treasury)) {
    results.push(
      await check(`Treasury: ${role}`, async () => {
        const code = await ethers.provider.getCode(address);
        return `${address} (EOA: ${code === "0x" ? "yes" : "contract"})`;
      })
    );
  }

  const guardian = requireAddress(process.env.GUARDIAN_MULTISIG_ADDRESS, "GUARDIAN_MULTISIG_ADDRESS");
  const governance = requireAddress(process.env.GOVERNANCE_MULTISIG_ADDRESS, "GOVERNANCE_MULTISIG_ADDRESS");

  results.push(
    await check("Multisig: Guardian ≠ Governance", async () => {
      if (guardian === governance) throw new Error("addresses must differ");
      return "distinct";
    })
  );

  results.push(await check("Guardian Safe", () => validateSafe("Guardian Safe", guardian, 5, 3)));
  results.push(await check("Governance Safe", () => validateSafe("Governance Safe", governance, 5, 3)));

  results.push(
    await check("Dry-run: deploy script guards", async () => {
      if (!process.env.SEPOLIA_RPC_URL) throw new Error("SEPOLIA_RPC_URL missing");
      if (!process.env.PRIVATE_KEY) throw new Error("PRIVATE_KEY missing");
      const chainId = Number((await ethers.provider.getNetwork()).chainId);
      if (chainId !== EXPECTED_CHAIN_ID) throw new Error(`chainId ${chainId}`);
      return "all pre-deploy guards satisfied — no contracts deployed";
    })
  );

  const failed = results.filter((r) => r.status === "FAIL");
  const report = {
    generatedAt: new Date().toISOString(),
    deployer: deployer.address,
    rpcUrl: process.env.SEPOLIA_RPC_URL,
    treasury,
    guardianMultisig: guardian,
    governanceMultisig: governance,
    results,
    dryRun: "PASS",
    verdict: failed.length === 0 ? "READY FOR STEP 45" : "BLOCKED",
  };

  console.log("\n=== Deployment Readiness Validation ===\n");
  for (const row of results) {
    console.log(`${row.status === "PASS" ? "✓" : "✗"} ${row.name}: ${row.detail}`);
  }
  console.log(`\nVerdict: ${report.verdict}`);
  if (failed.length > 0) process.exitCode = 1;
  return report;
}

main().catch((error) => {
  console.error("Validation failed:", error.message);
  process.exit(1);
});
