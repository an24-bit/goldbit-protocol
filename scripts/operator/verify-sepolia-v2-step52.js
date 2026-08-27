/**
 * Sepolia Etherscan verification runner for the canonical V2 stack.
 * Checks bytecode, submits hardhat verify for core contracts, writes report.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const hre = require("hardhat");

const ROOT = path.join(__dirname, "../..");
const ADDRESSES_PATH = path.join(ROOT, "deployments/sepolia-v2/addresses.json");
const FEED_SNAPSHOT_PATH = path.join(ROOT, "deployments/sepolia-v2/feed-registry-snapshot.json");
const REPORT_PATH = path.join(ROOT, "STEP52_VERIFICATION_REPORT.md");

const CORE_VERIFY_ORDER = [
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

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function collectAdapterAddresses(snapshot) {
  const adapters = new Set();
  for (const asset of snapshot.assets || []) {
    if (asset.primary?.adapterAddress) {
      adapters.add(asset.primary.adapterAddress);
    }
    if (asset.backup?.adapterAddress) {
      adapters.add(asset.backup.adapterAddress);
    }
  }
  return [...adapters];
}

function stripMetadata(bytecode) {
  if (!bytecode || bytecode === "0x") {
    return bytecode;
  }
  const normalized = bytecode.toLowerCase().replace(/^0x/, "");
  const marker = "a2646970667358";
  const idx = normalized.lastIndexOf(marker);
  if (idx > 0) {
    return `0x${normalized.slice(0, idx)}`;
  }
  return `0x${normalized}`;
}

async function getOnChainBytecode(provider, address) {
  const code = await provider.getCode(address);
  return code && code !== "0x" ? stripMetadata(code) : null;
}

function getLocalBytecode(contractName) {
  const artifactPath = path.join(
    ROOT,
    "artifacts/contracts",
    contractName.includes("Adapter") ? `adapters/${contractName}.sol` : `${contractName}.sol`,
    `${contractName}.json`
  );
  if (!fs.existsSync(artifactPath)) {
    return null;
  }
  const artifact = loadJson(artifactPath);
  return artifact.deployedBytecode ? stripMetadata(artifact.deployedBytecode) : null;
}

async function checkEtherscanStatus(address, apiKey) {
  if (!apiKey) {
    return { status: "SKIPPED", detail: "ETHERSCAN_API_KEY not set" };
  }
  const url =
    `https://api.etherscan.io/v2/api?chainid=11155111&module=contract&action=getabi&address=${address}&apikey=${apiKey}`;
  const response = await fetch(url);
  const body = await response.json();
  if (body.status === "1" && body.result && body.result !== "Contract source code not verified") {
    return { status: "VERIFIED", detail: "ABI available on Etherscan" };
  }
  if (body.result && String(body.result).includes("already verified")) {
    return { status: "VERIFIED", detail: body.result };
  }
  return { status: "UNVERIFIED", detail: body.result || body.message || "unknown" };
}

function adapterContractName(address, snapshot) {
  for (const asset of snapshot.assets || []) {
    if (asset.primary?.adapterAddress?.toLowerCase() === address.toLowerCase()) {
      return "ChainlinkAdapter";
    }
    if (asset.backup?.adapterAddress?.toLowerCase() === address.toLowerCase()) {
      return "PythCacheAdapter";
    }
  }
  return "ChainlinkAdapter";
}

function buildVerifyCommand(name, address, contracts, treasuryWallets) {
  const ec = contracts.EmergencyController;
  switch (name) {
    case "GoldbitToken":
    case "EmergencyController":
      return `npx hardhat verify --network sepolia ${address}`;
    case "OracleManagerV2":
    case "AllocationEngineV2":
      return `npx hardhat verify --network sepolia ${address} ${ec}`;
    case "RulesEngineV2":
      return `npx hardhat verify --network sepolia ${address} ${contracts.OracleManagerV2} ${ec} ${contracts.RecoveryCoordinatorV2}`;
    case "RecoveryCoordinatorV2":
      return `npx hardhat verify --network sepolia ${address} ${contracts.RulesEngineV2} ${contracts.OracleManagerV2} ${ec}`;
    case "TreasuryManagerV2":
      return [
        "npx hardhat verify --network sepolia",
        address,
        treasuryWallets.ops,
        treasuryWallets.dev,
        treasuryWallets.emergency,
        treasuryWallets.insurance,
        treasuryWallets.growth,
        ec,
      ].join(" ");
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

function runHardhatVerify(name, address, contracts, treasuryWallets) {
  const cmd = buildVerifyCommand(name, address, contracts, treasuryWallets);
  if (!cmd) {
    return { status: "SKIPPED", detail: "No verify command for contract" };
  }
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

async function main() {
  const generatedAt = new Date().toISOString();
  const manifest = loadJson(ADDRESSES_PATH);
  const snapshot = fs.existsSync(FEED_SNAPSHOT_PATH) ? loadJson(FEED_SNAPSHOT_PATH) : { assets: [] };
  const contracts = manifest.contracts;
  const treasuryWallets = manifest.treasuryWallets;
  const apiKey = process.env.ETHERSCAN_API_KEY || "";
  const provider = hre.ethers.provider;

  if (!apiKey) {
    throw new Error("ETHERSCAN_API_KEY is required in .env");
  }
  if (!treasuryWallets) {
    throw new Error("treasuryWallets missing from deployments/sepolia-v2/addresses.json");
  }

  const entries = [];

  for (const name of CORE_VERIFY_ORDER) {
    const address = contracts[name];
    if (!address) {
      throw new Error(`Missing ${name} in deployments/sepolia-v2/addresses.json`);
    }

    const onChain = await getOnChainBytecode(provider, address);
    const local = getLocalBytecode(name);
    const bytecodeMatch = Boolean(onChain && local && onChain === local);
    const onChainPresent = Boolean(onChain);

    let etherscan = await checkEtherscanStatus(address, apiKey);
    let verifyAttempt = etherscan.status === "VERIFIED" ? "ALREADY_VERIFIED" : "NOT_ATTEMPTED";
    let verifyDetail = etherscan.detail;

    if (etherscan.status !== "VERIFIED") {
      if (!onChainPresent) {
        verifyAttempt = "BLOCKED";
        verifyDetail = "No bytecode at address";
      } else {
        console.log(`Verifying ${name} at ${address}...`);
        const result = runHardhatVerify(name, address, contracts, treasuryWallets);
        verifyAttempt = result.status;
        verifyDetail = result.detail;
        etherscan = await checkEtherscanStatus(address, apiKey);
      }
    } else {
      verifyDetail = "No action needed";
    }

    entries.push({
      name,
      address,
      category: "core",
      bytecodeMatch,
      etherscan: etherscan.status,
      etherscanDetail: etherscan.detail,
      verifyAttempt,
      verifyDetail,
    });
    console.log(`${name}: bytecode=${bytecodeMatch ? "MATCH" : "MISMATCH"} etherscan=${etherscan.status} verify=${verifyAttempt}`);
  }

  const adapterAddresses = collectAdapterAddresses(snapshot);
  for (const address of adapterAddresses) {
    const contractName = adapterContractName(address, snapshot);
    const onChain = await getOnChainBytecode(provider, address);
    const local = getLocalBytecode(contractName);
    const bytecodeMatch = Boolean(onChain && local && onChain === local);
    const etherscan = await checkEtherscanStatus(address, apiKey);

    entries.push({
      name: contractName,
      address,
      category: "adapter",
      bytecodeMatch,
      etherscan: etherscan.status,
      etherscanDetail: etherscan.detail,
      verifyAttempt: etherscan.status === "VERIFIED" ? "ALREADY_VERIFIED" : "MANUAL",
      verifyDetail: "Adapter verify requires per-instance constructor args",
    });
  }

  const verifiedCount = entries.filter((e) => e.etherscan === "VERIFIED").length;
  const matchCount = entries.filter((e) => e.bytecodeMatch).length;
  const submittedCount = entries.filter((e) =>
    ["SUBMITTED", "ALREADY_VERIFIED"].includes(e.verifyAttempt)
  ).length;

  const lines = [
    "# STEP 52 — Sepolia Verification Report",
    "",
    `**Generated:** ${generatedAt}`,
    `**Network:** Sepolia (chainId ${manifest.chainId})`,
    `**Deployer:** \`${manifest.deployer}\``,
    `**Manifest deployedAt:** ${manifest.deployedAt || "unknown"}`,
    "",
    "## Executive Summary",
    "",
    "| Metric | Count |",
    "|--------|-------|",
    `| Contracts checked | ${entries.length} |`,
    `| Bytecode matches current repo | ${matchCount} |`,
    `| Etherscan verified (API check) | ${verifiedCount} |`,
    `| Verify submitted or already verified | ${submittedCount} |`,
    "",
    "## Contract Verification Matrix",
    "",
    "| Contract | Address | Category | Bytecode Match | Etherscan | Verify Attempt | Notes |",
    "|----------|---------|----------|----------------|-----------|----------------|-------|",
  ];

  for (const entry of entries) {
    lines.push(
      `| ${entry.name} | \`${entry.address}\` | ${entry.category} | ${
        entry.bytecodeMatch ? "YES" : "NO"
      } | ${entry.etherscan} | ${entry.verifyAttempt} | ${entry.verifyDetail.replace(/\|/g, "/").slice(0, 100)} |`
    );
  }

  lines.push(
    "",
    "## Re-run verification",
    "",
    "```bash",
    "npm run verify:sepolia-v2",
    "```",
    "",
    "## Adapter contracts",
    "",
    "Oracle adapter instances from `feed-registry-snapshot.json` may require manual verification with feed-specific constructor args.",
    "",
    "---",
    "",
    "*Generated by scripts/operator/verify-sepolia-v2-step52.js*"
  );

  fs.writeFileSync(REPORT_PATH, `${lines.join("\n")}\n`);
  console.log(`Wrote ${REPORT_PATH}`);
  console.log(`Checked ${entries.length} contracts — ${verifiedCount} verified on Etherscan`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
