/**
 * Etherscan verification for Goldbit 10/10 blueprint Sepolia modules.
 * Reads deployments/sepolia-v2/blueprint-addresses.json + core manifest for constructor args.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const hre = require("hardhat");

const ROOT = path.join(__dirname, "../..");
const CORE_PATH = path.join(ROOT, "deployments/sepolia-v2/addresses.json");
const BLUEPRINT_PATH = path.join(ROOT, "deployments/sepolia-v2/blueprint-addresses.json");
const REPORT_PATH = path.join(ROOT, "STEP60_BLUEPRINT_VERIFICATION_REPORT.md");

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function checkEtherscanStatus(address, apiKey, retries = 3) {
  if (!apiKey) {
    return { status: "SKIPPED", detail: "ETHERSCAN_API_KEY not set" };
  }
  const url =
    `https://api.etherscan.io/v2/api?chainid=11155111&module=contract&action=getabi&address=${address}&apikey=${apiKey}`;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url);
      const body = await response.json();
      if (body.status === "1" && body.result && body.result !== "Contract source code not verified") {
        return { status: "VERIFIED", detail: "ABI available on Etherscan" };
      }
      if (body.result && String(body.result).includes("already verified")) {
        return { status: "VERIFIED", detail: body.result };
      }
      return { status: "UNVERIFIED", detail: body.result || body.message || "unknown" };
    } catch (err) {
      if (attempt === retries) {
        return { status: "UNKNOWN", detail: `API check failed: ${err.message}` };
      }
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  return { status: "UNKNOWN", detail: "API check exhausted retries" };
}

function runHardhatVerify(cmd) {
  try {
    execSync(cmd, { cwd: ROOT, stdio: "pipe", env: process.env });
    return { status: "SUBMITTED", detail: "hardhat verify succeeded" };
  } catch (error) {
    const output = `${error.stdout || ""}${error.stderr || ""}${error.message}`;
    if (output.includes("Already Verified") || output.includes("already verified")) {
      return { status: "ALREADY_VERIFIED", detail: "Contract already verified on Etherscan" };
    }
    return {
      status: "FAILED",
      detail: output.split("\n").filter(Boolean).slice(-3).join(" ").slice(0, 240),
    };
  }
}

function buildVerifyCommands(blueprint, core) {
  const ec = core.contracts.EmergencyController;
  const treasury = core.contracts.TreasuryManagerV2;
  const gbit = core.contracts.GoldbitToken;
  const c = blueprint.contracts;

  return [
    {
      name: "FeeCollector",
      address: c.FeeCollector,
      cmd: `npx hardhat verify --network sepolia ${c.FeeCollector} ${ec} ${treasury}`,
    },
    {
      name: "SepoliaDemoStablecoin",
      address: c.SepoliaDemoStablecoin,
      cmd: `npx hardhat verify --network sepolia ${c.SepoliaDemoStablecoin} "Goldbit Sepolia Demo USD" "gUSD"`,
    },
    {
      name: "ClientPoolLedgerStub",
      address: c.ClientPoolLedgerStub,
      cmd: `npx hardhat verify --network sepolia ${c.ClientPoolLedgerStub} ${c.SepoliaDemoStablecoin} ${c.FeeCollector} ${ec}`,
    },
    {
      name: "VestingFactory",
      address: c.VestingFactory,
      cmd: `npx hardhat verify --network sepolia ${c.VestingFactory} ${gbit}`,
    },
  ];
}

async function main() {
  const apiKey = process.env.ETHERSCAN_API_KEY || "";
  if (!apiKey) {
    throw new Error("ETHERSCAN_API_KEY is required in .env");
  }
  if (!fs.existsSync(BLUEPRINT_PATH)) {
    throw new Error("Run npm run deploy:blueprint-sepolia first");
  }

  const blueprint = loadJson(BLUEPRINT_PATH);
  const core = loadJson(CORE_PATH);
  const generatedAt = new Date().toISOString();
  const entries = [];

  for (const item of buildVerifyCommands(blueprint, core)) {
    let etherscan = await checkEtherscanStatus(item.address, apiKey);
    let verifyAttempt = etherscan.status === "VERIFIED" ? "ALREADY_VERIFIED" : "NOT_ATTEMPTED";
    let verifyDetail = etherscan.detail;

    if (etherscan.status !== "VERIFIED") {
      console.log(`Verifying ${item.name} at ${item.address}...`);
      const result = runHardhatVerify(item.cmd);
      verifyAttempt = result.status;
      verifyDetail = result.detail;
      etherscan = await checkEtherscanStatus(item.address, apiKey);
    } else {
      verifyDetail = "No action needed";
    }

    entries.push({
      name: item.name,
      address: item.address,
      etherscan: etherscan.status,
      verifyAttempt,
      verifyDetail,
    });
    console.log(`${item.name}: etherscan=${etherscan.status} verify=${verifyAttempt}`);
  }

  const verifiedCount = entries.filter((e) => e.etherscan === "VERIFIED").length;
  const lines = [
    "# STEP 60 — Blueprint Sepolia Verification Report",
    "",
    `**Generated:** ${generatedAt}`,
    `**Network:** Sepolia (chainId 11155111)`,
    `**Blueprint version:** ${blueprint.blueprintVersion || "v1.0"}`,
    `**Status:** ${blueprint.status}`,
    "",
    "## Summary",
    "",
    `| Metric | Count |`,
    `|--------|-------|`,
    `| Blueprint modules checked | ${entries.length} |`,
    `| Etherscan verified | ${verifiedCount} |`,
    "",
    "## Verification matrix",
    "",
    "| Contract | Address | Etherscan | Verify attempt | Notes |",
    "|----------|---------|-----------|----------------|-------|",
  ];

  for (const e of entries) {
    lines.push(
      `| ${e.name} | \`${e.address}\` | ${e.etherscan} | ${e.verifyAttempt} | ${e.verifyDetail.replace(/\|/g, "/").slice(0, 100)} |`
    );
  }

  lines.push(
    "",
    "## Re-run",
    "",
    "```bash",
    "npm run verify:blueprint-sepolia",
    "```",
    "",
    "*Generated by scripts/operator/verify-blueprint-sepolia.js*"
  );

  fs.writeFileSync(REPORT_PATH, `${lines.join("\n")}\n`);
  console.log(`Wrote ${REPORT_PATH}`);
  console.log(`Blueprint verification: ${verifiedCount}/${entries.length} verified`);

  if (verifiedCount < entries.length) {
    const unknown = entries.filter((e) => e.etherscan !== "VERIFIED").length;
    console.warn(`Warning: ${unknown} contract(s) not confirmed verified — re-run if API was flaky`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
