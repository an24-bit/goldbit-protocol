#!/usr/bin/env node
/**
 * One-shot refresh of GOLD / SILVER / PLATINUM Pyth price caches on Sepolia.
 * Run before weekly health-check if metals show ALL_ORACLES_UNAVAILABLE.
 *
 * Usage:
 *   npm run refresh:metals-sepolia
 *   npm run refresh:metals-sepolia -- --dry-run
 */
"use strict";

require("dotenv").config();
const { ethers } = require("ethers");
const { refreshMetalOracles } = require("./lib/metal-oracle-refresh");

const EXPECTED_CHAIN_ID = 11155111n;

function log(scope, message) {
  console.log(`[${new Date().toISOString()}] [${scope}] ${message}`);
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const { SEPOLIA_RPC_URL, PRIVATE_KEY, SEPOLIA_KEEPER_PRIVATE_KEY } = process.env;
  if (!SEPOLIA_RPC_URL) throw new Error("SEPOLIA_RPC_URL is not set");

  const pk = SEPOLIA_KEEPER_PRIVATE_KEY || PRIVATE_KEY;
  if (!pk && !dryRun) {
    throw new Error("PRIVATE_KEY or SEPOLIA_KEEPER_PRIVATE_KEY required for live refresh");
  }

  const provider = new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);
  const network = await provider.getNetwork();
  if (network.chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Expected Sepolia (${EXPECTED_CHAIN_ID}), got ${network.chainId}`);
  }

  const signer = pk
    ? new ethers.Wallet(pk, provider)
    : ethers.Wallet.createRandom().connect(provider);

  log("refresh", dryRun ? "DRY-RUN — no transactions" : `signer ${signer.address}`);
  const result = await refreshMetalOracles(signer, { dryRun, log });
  log("refresh", `done — ${result.refreshed} refreshed, ${result.skipped} skipped`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
