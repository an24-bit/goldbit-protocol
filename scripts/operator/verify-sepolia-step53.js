/**
 * STEP 53 — Etherscan verification for redeployed STEP 52 contracts on Sepolia.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { loadManifest } = require("../lib/v2-ownership");

const ROOT = path.join(__dirname, "../..");
const REPORT_PATH = path.join(ROOT, "STEP53_VERIFICATION_LOG.json");

const STEP53_CONTRACTS = ["RewardsManagerV2", "GovernanceV2", "GovernanceExecutorV2"];

function buildVerifyCommand(name, address, contracts) {
  const ec = contracts.EmergencyController;
  switch (name) {
    case "RewardsManagerV2":
      return `npx hardhat verify --network sepolia ${address} ${contracts.GoldbitToken} ${ec}`;
    case "GovernanceV2":
      return `npx hardhat verify --network sepolia ${address} ${ec} ${contracts.GovernanceExecutorV2}`;
    case "GovernanceExecutorV2":
      return [
        "npx hardhat verify --network sepolia",
        address,
        contracts.GovernanceV2,
        ec,
        contracts.OracleManagerV2,
        contracts.AllocationEngineV2,
        contracts.TreasuryManagerV2,
        contracts.RulesEngineV2,
        contracts.RewardsManagerV2,
      ].join(" ");
    default:
      return null;
  }
}

async function checkEtherscanStatus(address, apiKey) {
  if (!apiKey) {
    return { status: "SKIPPED", detail: "ETHERSCAN_API_KEY not set" };
  }
  const url =
    `https://api-sepolia.etherscan.io/api?module=contract&action=getabi&address=${address}&apikey=${apiKey}`;
  const response = await fetch(url);
  const body = await response.json();
  if (body.status === "1" && body.result && body.result !== "Contract source code not verified") {
    return { status: "VERIFIED", detail: "ABI available" };
  }
  return { status: "UNVERIFIED", detail: body.result || body.message || "unknown" };
}

async function main() {
  const apiKey = process.env.ETHERSCAN_API_KEY || "";
  const { contracts } = loadManifest("sepolia-v2");
  const results = [];

  for (const name of STEP53_CONTRACTS) {
    const address = contracts[name];
    const before = await checkEtherscanStatus(address, apiKey);
    let verifyStatus = "NOT_ATTEMPTED";
    let verifyDetail = "";

    if (!apiKey) {
      verifyStatus = "SKIPPED";
      verifyDetail = "ETHERSCAN_API_KEY not set";
    } else if (before.status === "VERIFIED") {
      verifyStatus = "ALREADY_VERIFIED";
      verifyDetail = "Contract already verified on Etherscan";
    } else {
      const cmd = buildVerifyCommand(name, address, contracts);
      try {
        execSync(cmd, { cwd: ROOT, stdio: "pipe", env: process.env });
        verifyStatus = "SUBMITTED";
        verifyDetail = "hardhat verify succeeded";
      } catch (error) {
        const output = `${error.stdout || ""}${error.stderr || ""}${error.message}`;
        verifyStatus = output.includes("Already Verified") ? "ALREADY_VERIFIED" : "FAILED";
        verifyDetail = output.split("\n").filter(Boolean).slice(-2).join(" ");
      }
    }

    const after = await checkEtherscanStatus(address, apiKey);
    results.push({
      contract: name,
      address,
      beforeEtherscan: before.status,
      verifyAttempt: verifyStatus,
      verifyDetail,
      afterEtherscan: after.status,
    });
    console.log(`${name}: ${verifyStatus} (${address})`);
  }

  fs.writeFileSync(REPORT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  console.log("Wrote", REPORT_PATH);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
