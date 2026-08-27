#!/usr/bin/env node
/**
 * Goldbit Keeper — autonomous RulesEngineV2 driver for Sepolia.
 *
 * Polls oracle prices on a fixed interval and drives the on-chain rule lifecycle
 * with zero manual intervention:
 *   ACTIVE  → (7% drawdown) → SAFETY_EXIT → RECOVERY_MONITOR → (price clears hurdle) → ACTIVE
 * and sweeps accumulated protocol fees from TreasuryManagerV2 to the routing wallets.
 *
 * The keeper only ever calls functions that are open to any caller
 * (triggerSafetyExit, startRecoveryMonitoring, submitAssessment, triggerRecovery,
 * updateHighWaterMark, distributeFees). It never performs owner-only actions
 * (registerAsset, allocation changes, governance) and never moves custody.
 *
 * Required environment variables (.env):
 *   SEPOLIA_RPC_URL            JSON-RPC endpoint for Sepolia
 *
 * Live mode also requires:
 *   SEPOLIA_KEEPER_PRIVATE_KEY Funded keeper key that signs the automation txs
 *
 * Optional environment variables:
 *   KEEPER_POLL_MS             Poll interval in ms (default 60000)
 *   KEEPER_MIN_ETH_WEI         Min treasury ETH balance before distribute (default 0.01 ETH)
 *   KEEPER_MIN_GBIT_WEI        Min treasury GBIT balance before distribute (default 1 GBIT)
 *   KEEPER_UPDATE_HWM          "false" to disable high-water-mark tracking (default enabled)
 *   KEEPER_TX_TIMEOUT_MS       Tx confirmation timeout in ms (default 180000)
 *   KEEPER_DRY_RUN             "true" to enable dry-run without CLI flag
 *
 * Usage:
 *   node scripts/goldbit-keeper.js
 *   node scripts/goldbit-keeper.js --dry-run --once
 *   npm run keeper:dry-run
 */

"use strict";

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");
const { refreshMetalOracles } = require("./lib/metal-oracle-refresh");

const EXPECTED_CHAIN_ID = 11155111n;
const REPO_ROOT = path.resolve(__dirname, "..");
const ARTIFACTS_DIR = path.join(REPO_ROOT, "artifacts", "contracts");
const MANIFEST_PATH = path.join(REPO_ROOT, "deployments", "sepolia-v2", "addresses.json");

// RulesEngineV2 SleeveState enum.
const STATE = { ACTIVE: 0n, SAFETY_EXIT: 1n, RECOVERY_MONITOR: 2n };
const STATE_LABEL = { 0: "ACTIVE", 1: "SAFETY_EXIT", 2: "RECOVERY_MONITOR" };

// Volatile mandate assets with drawdown sleeves. IDs match keccak256(symbol) on-chain.
// USDC (cash reserve) and SOVEREIGN (allocation bucket / tokenised bonds) intentionally
// have no drawdown sleeve, so they are not tracked here.
const TRACKED_ASSETS = ["GOLD", "SILVER", "PLATINUM", "BTC", "ETH"];

const CLI = parseCli();

const CONFIG = {
  dryRun: CLI.dryRun,
  runOnce: CLI.runOnce,
  pollMs: intEnv("KEEPER_POLL_MS", 60_000),
  minEthWei: bigEnv("KEEPER_MIN_ETH_WEI", ethers.parseEther("0.01")),
  minGbitWei: bigEnv("KEEPER_MIN_GBIT_WEI", ethers.parseUnits("1", 18)),
  updateHwm: process.env.KEEPER_UPDATE_HWM !== "false",
  txTimeoutMs: intEnv("KEEPER_TX_TIMEOUT_MS", 180_000),
};

let shuttingDown = false;

function parseCli() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run") || process.env.KEEPER_DRY_RUN === "true";
  const runOnce = args.includes("--once");
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: node scripts/goldbit-keeper.js [options]

Options:
  --dry-run   Read Sepolia state only — log actions, never broadcast transactions
  --once      Run a single tick then exit (useful with --dry-run for local testing)
  --help      Show this help

Examples:
  node scripts/goldbit-keeper.js --dry-run --once
  npm run keeper:dry-run
`);
    process.exit(0);
  }
  const unknown = args.filter((a) => !["--dry-run", "--once"].includes(a));
  if (unknown.length > 0) {
    throw new Error(`Unknown argument(s): ${unknown.join(", ")}. Use --help.`);
  }
  return { dryRun, runOnce };
}

function log(scope, message) {
  const stamp = new Date().toISOString();
  console.log(`[${stamp}] [${scope}] ${message}`);
}

function intEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid ${name}: ${raw}`);
  }
  return value;
}

function bigEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  try {
    return BigInt(raw);
  } catch {
    throw new Error(`Invalid ${name} (expected integer wei): ${raw}`);
  }
}

function loadAbi(contractName) {
  const artifactPath = path.join(ARTIFACTS_DIR, `${contractName}.sol`, `${contractName}.json`);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(
      `Missing artifact for ${contractName} at ${artifactPath}. Run "npx hardhat compile" first.`
    );
  }
  return JSON.parse(fs.readFileSync(artifactPath, "utf8")).abi;
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Missing deployment manifest at ${MANIFEST_PATH}`);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const required = [
    "EmergencyController",
    "OracleManagerV2",
    "RulesEngineV2",
    "RecoveryCoordinatorV2",
    "TreasuryManagerV2",
    "GoldbitToken",
  ];
  for (const name of required) {
    if (!manifest.contracts?.[name]) {
      throw new Error(`Manifest missing contract address for ${name}`);
    }
  }
  return manifest;
}

async function confirm(tx, label) {
  log("tx", `${label} submitted ${tx.hash}`);
  const receipt = await tx.wait(1, CONFIG.txTimeoutMs);
  if (!receipt) {
    throw new Error(`${label}: no receipt within ${CONFIG.txTimeoutMs}ms`);
  }
  log("tx", `${label} confirmed in block ${receipt.blockNumber} (gas ${receipt.gasUsed})`);
  return receipt;
}

/**
 * In live mode: broadcast and confirm.
 * In dry-run mode: staticCall only — logs what would be sent, never broadcasts.
 * @returns {Promise<boolean>} true if the action succeeded or would succeed
 */
async function executeAction(ctx, { label, send, simulate }) {
  if (ctx.dryRun) {
    if (simulate) {
      try {
        await simulate();
        log("dry-run", `WOULD SEND ✓ ${label}`);
        return true;
      } catch (error) {
        log("dry-run", `WOULD SKIP ✗ ${label} — ${shortError(error)}`);
        return false;
      }
    }
    log("dry-run", `WOULD SEND ? ${label} (no simulation available)`);
    return true;
  }

  const tx = await send();
  await confirm(tx, label);
  return true;
}

async function buildContext() {
  const { SEPOLIA_RPC_URL, SEPOLIA_KEEPER_PRIVATE_KEY } = process.env;
  if (!SEPOLIA_RPC_URL) throw new Error("SEPOLIA_RPC_URL is not set");

  const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);
  const network = await provider.getNetwork();
  if (network.chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Connected to chainId ${network.chainId}, expected ${EXPECTED_CHAIN_ID} (Sepolia)`);
  }

  let wallet;
  if (CONFIG.dryRun) {
    // Dry-run never broadcasts — a throwaway key is fine if none is configured.
    wallet = SEPOLIA_KEEPER_PRIVATE_KEY
      ? new ethers.Wallet(SEPOLIA_KEEPER_PRIVATE_KEY, provider)
      : ethers.Wallet.createRandom().connect(provider);
  } else {
    if (!SEPOLIA_KEEPER_PRIVATE_KEY) {
      throw new Error("SEPOLIA_KEEPER_PRIVATE_KEY is not set (required for live mode)");
    }
    wallet = new ethers.Wallet(SEPOLIA_KEEPER_PRIVATE_KEY, provider);
  }

  const manifest = loadManifest();
  const { contracts } = manifest;

  const emergency = new ethers.Contract(contracts.EmergencyController, loadAbi("EmergencyController"), wallet);
  const oracle = new ethers.Contract(contracts.OracleManagerV2, loadAbi("OracleManagerV2"), wallet);
  const rules = new ethers.Contract(contracts.RulesEngineV2, loadAbi("RulesEngineV2"), wallet);
  const recovery = new ethers.Contract(contracts.RecoveryCoordinatorV2, loadAbi("RecoveryCoordinatorV2"), wallet);
  const treasury = new ethers.Contract(contracts.TreasuryManagerV2, loadAbi("TreasuryManagerV2"), wallet);
  const token = new ethers.Contract(contracts.GoldbitToken, loadAbi("GoldbitToken"), wallet);

  return { dryRun: CONFIG.dryRun, provider, wallet, contracts, emergency, oracle, rules, recovery, treasury, token };
}

async function latestTimestamp(provider) {
  const block = await provider.getBlock("latest");
  return BigInt(block.timestamp);
}

async function handleActiveSleeve(ctx, symbol, assetId) {
  const { rules } = ctx;

  if (CONFIG.updateHwm) {
    try {
      await rules.updateHighWaterMark.staticCall(assetId);
      await executeAction(ctx, {
        label: `${symbol} updateHighWaterMark`,
        send: () => rules.updateHighWaterMark(assetId),
        simulate: () => rules.updateHighWaterMark.staticCall(assetId),
      });
    } catch (error) {
      if (!isExpectedRevert(error, ["NoNewHighWaterMark"])) {
        log(symbol, `updateHighWaterMark skipped: ${shortError(error)}`);
      }
    }
  }

  let breached;
  try {
    breached = await rules.checkDrawdown.staticCall(assetId);
  } catch (error) {
    log(symbol, `checkDrawdown unavailable: ${shortError(error)}`);
    return;
  }

  if (!breached) {
    log(symbol, "ACTIVE — no drawdown breach");
    return;
  }

  log(symbol, "7% drawdown breached → triggering safety exit");
  await executeAction(ctx, {
    label: `${symbol} triggerSafetyExit`,
    send: () => rules.triggerSafetyExit(assetId),
    simulate: () => rules.triggerSafetyExit.staticCall(assetId),
  });
  await executeAction(ctx, {
    label: `${symbol} startRecoveryMonitoring`,
    send: () => rules.startRecoveryMonitoring(assetId),
    simulate: () => rules.startRecoveryMonitoring.staticCall(assetId),
  });
}

async function handleSafetyExitSleeve(ctx, symbol, assetId) {
  const { rules } = ctx;
  log(symbol, "SAFETY_EXIT → starting recovery monitoring");
  await executeAction(ctx, {
    label: `${symbol} startRecoveryMonitoring`,
    send: () => rules.startRecoveryMonitoring(assetId),
    simulate: () => rules.startRecoveryMonitoring.staticCall(assetId),
  });
}

async function handleRecoveryMonitorSleeve(ctx, symbol, assetId) {
  const { provider, oracle, rules, recovery } = ctx;

  let validatedPrice;
  try {
    validatedPrice = await oracle.getValidatedPrice.staticCall(assetId);
    log(symbol, `RECOVERY_MONITOR — validated price ${validatedPrice}`);
  } catch (error) {
    log(symbol, `RECOVERY_MONITOR — validated price unavailable: ${shortError(error)}`);
    return;
  }

  const assessmentTs = await latestTimestamp(provider);

  let assessmentOk;
  try {
    assessmentOk = await executeAction(ctx, {
      label: `${symbol} submitAssessment(price=${validatedPrice}, ts=${assessmentTs})`,
      send: () => recovery.submitAssessment(assetId, validatedPrice, assessmentTs),
      simulate: () => recovery.submitAssessment.staticCall(assetId, validatedPrice, assessmentTs),
    });
  } catch (error) {
    if (isExpectedRevert(error, ["PrimaryOracleUnhealthy", "OracleDisagreement", "PriceToleranceExceeded"])) {
      log(symbol, `RECOVERY_MONITOR — assessment deferred: ${shortError(error)}`);
      return;
    }
    throw error;
  }

  if (!assessmentOk) return;

  const conditionsMet = await rules.checkRecoveryConditions(assetId);
  if (!conditionsMet) {
    const hurdle = await rules.getReentryHurdlePrice(assetId);
    log(symbol, `RECOVERY_MONITOR — price ${validatedPrice} below reentry hurdle ${hurdle}`);
    return;
  }

  log(symbol, "recovery conditions met → triggering recovery");
  await executeAction(ctx, {
    label: `${symbol} triggerRecovery`,
    send: () => rules.triggerRecovery(assetId),
    simulate: () => rules.triggerRecovery.staticCall(assetId),
  });
}

async function processAsset(ctx, symbol) {
  const assetId = ethers.id(symbol);

  let registered;
  try {
    registered = await ctx.rules.isSleeveRegistered(assetId);
  } catch (error) {
    log(symbol, `sleeve registration check failed: ${shortError(error)}`);
    return;
  }
  if (!registered) {
    if (ctx.dryRun) {
      log(symbol, "not registered on RulesEngineV2 — skipped");
    }
    return;
  }

  let sleeve;
  try {
    sleeve = await ctx.rules.getSleeveRecord(assetId);
  } catch (error) {
    log(symbol, `sleeve read failed: ${shortError(error)}`);
    return;
  }

  const state = sleeve.currentState;
  log(symbol, `state=${STATE_LABEL[Number(state)] ?? state} hwm=${sleeve.highWaterMark}`);

  try {
    if (state === STATE.ACTIVE) {
      await handleActiveSleeve(ctx, symbol, assetId);
    } else if (state === STATE.SAFETY_EXIT) {
      await handleSafetyExitSleeve(ctx, symbol, assetId);
    } else if (state === STATE.RECOVERY_MONITOR) {
      await handleRecoveryMonitorSleeve(ctx, symbol, assetId);
    } else {
      log(symbol, `unknown sleeve state ${state}`);
    }
  } catch (error) {
    log(symbol, `action failed (${STATE_LABEL[Number(state)] ?? state}): ${shortError(error)}`);
  }
}

async function sweepTreasury(ctx) {
  const { provider, treasury, token, contracts } = ctx;

  try {
    const ethBalance = await provider.getBalance(contracts.TreasuryManagerV2);
    if (ethBalance >= CONFIG.minEthWei && ethBalance > 0n) {
      log("treasury", `${ctx.dryRun ? "would distribute" : "distributing"} ${ethers.formatEther(ethBalance)} ETH`);
      await executeAction(ctx, {
        label: "treasury distributeFees (ETH)",
        send: () => treasury.getFunction("distributeFees()")(),
        simulate: () => treasury.getFunction("distributeFees()").staticCall(),
      });
    } else if (ctx.dryRun && ethBalance > 0n) {
      log("treasury", `ETH balance ${ethers.formatEther(ethBalance)} below threshold — no distribution`);
    }
  } catch (error) {
    log("treasury", `ETH distribution skipped: ${shortError(error)}`);
  }

  try {
    const gbitBalance = await token.balanceOf(contracts.TreasuryManagerV2);
    if (gbitBalance >= CONFIG.minGbitWei && gbitBalance > 0n) {
      log("treasury", `${ctx.dryRun ? "would distribute" : "distributing"} ${ethers.formatUnits(gbitBalance, 18)} GBIT`);
      await executeAction(ctx, {
        label: "treasury distributeFees (GBIT)",
        send: () => treasury.getFunction("distributeFees(address)")(contracts.GoldbitToken),
        simulate: () => treasury.getFunction("distributeFees(address)").staticCall(contracts.GoldbitToken),
      });
    } else if (ctx.dryRun && gbitBalance > 0n) {
      log("treasury", `GBIT balance ${ethers.formatUnits(gbitBalance, 18)} below threshold — no distribution`);
    }
  } catch (error) {
    log("treasury", `GBIT distribution skipped: ${shortError(error)}`);
  }
}

async function tick(ctx) {
  const isNormal = await ctx.emergency.isNormal();
  if (!isNormal) {
    log("tick", "EmergencyController is not NORMAL — protocol paused, skipping this tick");
    return;
  }

  log("tick", ctx.dryRun ? "DRY-RUN — reading chain state only" : "LIVE — may broadcast transactions");

  try {
    const metalResult = await refreshMetalOracles(ctx.wallet, { dryRun: ctx.dryRun, log });
    if (metalResult.refreshed > 0 || metalResult.skipped > 0) {
      log("metals", `oracle refresh: ${metalResult.refreshed} ok, ${metalResult.skipped} skipped`);
    }
  } catch (error) {
    log("metals", `oracle refresh failed: ${shortError(error)}`);
  }

  for (const symbol of TRACKED_ASSETS) {
    if (shuttingDown) return;
    await processAsset(ctx, symbol);
  }

  if (shuttingDown) return;
  await sweepTreasury(ctx);
}

function shortError(error) {
  if (error?.shortMessage) return error.shortMessage;
  if (error?.reason) return error.reason;
  if (error?.message) return error.message.split("\n")[0];
  return String(error);
}

function isExpectedRevert(error, customErrorNames) {
  const haystack = `${error?.shortMessage ?? ""} ${error?.reason ?? ""} ${error?.message ?? ""}`;
  return customErrorNames.some((name) => haystack.includes(name));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  log("keeper", `Goldbit Keeper starting${CONFIG.dryRun ? " [DRY-RUN]" : " [LIVE]"}`);
  const ctx = await buildContext();
  const balance = await ctx.provider.getBalance(ctx.wallet.address);

  log("keeper", `mode: ${CONFIG.dryRun ? "DRY-RUN (no transactions)" : "LIVE"}`);
  log("keeper", `signer: ${ctx.wallet.address}`);
  if (!CONFIG.dryRun) {
    log("keeper", `signer ETH balance: ${ethers.formatEther(balance)}`);
    if (balance === 0n) {
      log("keeper", "WARNING: signer has 0 ETH — transactions will fail until funded");
    }
  }
  log("keeper", CONFIG.runOnce ? "single tick (--once)" : `poll interval: ${CONFIG.pollMs}ms`);
  log("keeper", `tracking: ${TRACKED_ASSETS.join(", ")}`);
  log(
    "keeper",
    `treasury thresholds: ${ethers.formatEther(CONFIG.minEthWei)} ETH / ${ethers.formatUnits(CONFIG.minGbitWei, 18)} GBIT`
  );

  registerShutdown();

  do {
    const started = Date.now();
    try {
      await tick(ctx);
    } catch (error) {
      log("tick", `unhandled tick error: ${shortError(error)}`);
    }

    if (shuttingDown || CONFIG.runOnce) break;

    const elapsed = Date.now() - started;
    const wait = Math.max(0, CONFIG.pollMs - elapsed);
    log("tick", `cycle complete in ${elapsed}ms — next in ${wait}ms`);
    await sleep(wait);
  } while (!shuttingDown);

  log("keeper", CONFIG.dryRun ? "dry-run complete — no transactions were broadcast" : "shutdown complete");
}

function registerShutdown() {
  const handler = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    log("keeper", `received ${signal} — finishing current cycle then exiting`);
  };
  process.on("SIGINT", () => handler("SIGINT"));
  process.on("SIGTERM", () => handler("SIGTERM"));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
