/**
 * Validates that deployed Sepolia V2 contracts expose no user deposit/redeem paths
 * and documents the only intentional exit surfaces.
 *
 * Usage: npm run validate:exit-surfaces
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { REPO_ROOT } = require("../lib/v2-paths");

const ADDRESSES_FILE = path.join(REPO_ROOT, "deployments", "sepolia-v2", "addresses.json");
const ARTIFACTS_DIR = path.join(REPO_ROOT, "artifacts", "contracts");

const FORBIDDEN_FRAGMENTS = [
  "deposit",
  "withdraw",
  "redeem",
  "cashout",
  "exittofiat",
  "claimshares",
  "redeemshares",
  "unstake",
];

const DEPLOYED_MODULES = [
  "GoldbitToken",
  "EmergencyController",
  "OracleManagerV2",
  "RulesEngineV2",
  "RecoveryCoordinatorV2",
  "AllocationEngineV2",
  "TreasuryManagerV2",
  "RewardsManagerV2",
  "GovernanceV2",
  "GovernanceExecutorV2",
];

const ALLOWED_EXIT_SURFACES = [
  "GoldbitToken.transfer / burn — GBIT only; no protocol redemption",
  "RewardsManagerV2.claimRewards — GBIT from owner-pre-funded pool",
  "TreasuryManagerV2.distributeFees — protocol fee split (not user withdrawal)",
  "RulesEngineV2.triggerSafetyExit — sleeve state signal (not cash movement)",
];

function loadArtifact(contractName) {
  const artifactPath = path.join(ARTIFACTS_DIR, `${contractName}.sol`, `${contractName}.json`);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Artifact missing: ${artifactPath}`);
  }
  return JSON.parse(fs.readFileSync(artifactPath, "utf8"));
}

function forbiddenFunctions(abi, contractName) {
  const hits = [];
  for (const item of abi) {
    if (item.type !== "function" || !item.name) continue;
    const lower = item.name.toLowerCase();
    for (const fragment of FORBIDDEN_FRAGMENTS) {
      if (lower.includes(fragment)) {
        hits.push(`${contractName}.${item.name}`);
      }
    }
  }
  return hits;
}

function line(status, label, detail) {
  const prefix = status ? "PASS" : "FAIL";
  console.log(`${prefix}  ${label}: ${detail}`);
  return status;
}

async function main() {
  console.log("=== Goldbit exit-surface validation ===");
  console.log(`Network: ${network.name}`);

  if (!fs.existsSync(ADDRESSES_FILE)) {
    throw new Error(`Manifest not found: ${ADDRESSES_FILE}`);
  }

  const manifest = JSON.parse(fs.readFileSync(ADDRESSES_FILE, "utf8"));
  const provider = ethers.provider;
  let allPass = true;

  console.log("\n--- ABI boundary (no deposit / redeem / withdraw) ---");
  for (const contractName of DEPLOYED_MODULES) {
    const artifact = loadArtifact(contractName);
    const hits = forbiddenFunctions(artifact.abi, contractName);
    allPass =
      line(hits.length === 0, contractName, hits.length ? hits.join(", ") : "no forbidden surfaces") &&
      allPass;
  }

  console.log("\n--- AssetVault not deployed on Sepolia V2 ---");
  const assetVaultAddress = manifest.contracts?.AssetVault;
  if (!assetVaultAddress) {
    line(true, "AssetVault", "not in manifest (expected)");
  } else {
    const code = await provider.getCode(assetVaultAddress);
    allPass = line(code === "0x", "AssetVault bytecode", code === "0x" ? "empty" : "DEPLOYED") && allPass;
  }

  console.log("\n--- Deployed module bytecode present ---");
  for (const contractName of DEPLOYED_MODULES) {
    const address = manifest.contracts?.[contractName];
    if (!address) {
      allPass = line(false, contractName, "missing from manifest") && allPass;
      continue;
    }
    const code = await provider.getCode(address);
    allPass = line(code !== "0x", contractName, address) && allPass;
  }

  console.log("\n--- Documented exit surfaces (informational) ---");
  for (const surface of ALLOWED_EXIT_SURFACES) {
    console.log(`INFO  ${surface}`);
  }

  console.log("\n--- Equity / user cash-out (informational) ---");
  console.log("INFO  Equity investors: off-chain company share exits — not on Sepolia contracts");
  console.log("INFO  Future users: no deposit/withdraw product — not built");
  console.log("INFO  See docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md");

  console.log("\n=== Summary ===");
  if (allPass) {
    console.log("RESULT: PASS — no forbidden on-chain cash-out/deposit surfaces on Sepolia V2");
    process.exitCode = 0;
  } else {
    console.log("RESULT: FAIL — review failures above");
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
