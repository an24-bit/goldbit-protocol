/**
 * Refresh Sepolia PythCacheAdapter feeds for precious metals (GOLD, SILVER, PLATINUM).
 * Metals use Pyth-only on testnet; caches expire after ~1 hour unless refreshed.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const PYTH_SEPOLIA = "0xDd24F84d36BF92C65F92307595335bdFab5Bbd21";
const HERMES_BASE = "https://hermes.pyth.network";
const SNAPSHOT_PATH = path.join(__dirname, "..", "..", "deployments", "sepolia-v2", "mandate-completion-snapshot.json");

const PYTH_PRICE_IDS = {
  GOLD: "0x765d2ba906dbc32ca17cc11f5310a89e9ee1f6420508c63861f2f8ba4ee34bb2",
  SILVER: "0xf2fb02c32b055c805e7238d628e5e9dadef274376114eb1f012337cabe93871e",
  PLATINUM: "0x398e4bbc7cbf89d6648c21e08019d878967677753b3096799595c78f805a34e5",
};

const PYTH_ABI = ["function getUpdateFee(bytes[] calldata updateData) view returns (uint256)"];
const ADAPTER_ABI = ["function refresh(bytes[] calldata updateData) external payable"];

function loadMetalAdapters() {
  if (!fs.existsSync(SNAPSHOT_PATH)) return [];
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  return (snapshot.feedsRegistered || []).map((row) => ({
    symbol: row.symbol,
    primaryAdapter: row.primaryAdapter,
    pythPriceId: PYTH_PRICE_IDS[row.symbol],
  }));
}

async function fetchHermesUpdate(priceId) {
  const url = `${HERMES_BASE}/v2/updates/price/latest?ids[]=${priceId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hermes ${res.status} for ${priceId}`);
  const payload = await res.json();
  const hex = payload?.binary?.data?.[0];
  if (!hex) throw new Error(`Hermes returned no update for ${priceId}`);
  return [`0x${hex}`];
}

function shortError(error) {
  if (error?.shortMessage) return error.shortMessage;
  if (error?.reason) return error.reason;
  if (error?.message) return error.message.split("\n")[0];
  return String(error);
}

/**
 * Refresh primary Pyth adapters for all registered metals.
 * @param {import('ethers').Signer} signer
 * @param {{ dryRun?: boolean, log?: (scope: string, msg: string) => void }} opts
 */
async function refreshMetalOracles(signer, opts = {}) {
  const dryRun = Boolean(opts.dryRun);
  const log = opts.log || ((scope, msg) => console.log(`[${scope}] ${msg}`));
  const metals = loadMetalAdapters();
  if (metals.length === 0) {
    log("metals", "no metal adapters in mandate-completion-snapshot.json — skipped");
    return { refreshed: 0, skipped: 0 };
  }

  const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, signer);
  let refreshed = 0;
  let skipped = 0;

  for (const metal of metals) {
    if (!metal.pythPriceId || !metal.primaryAdapter) {
      log("metals", `${metal.symbol} — missing config, skipped`);
      skipped++;
      continue;
    }

    try {
      const updateData = await fetchHermesUpdate(metal.pythPriceId);
      const fee = await pyth.getUpdateFee(updateData);

      if (dryRun) {
        log("metals", `${metal.symbol} — WOULD REFRESH primary adapter (fee ${ethers.formatEther(fee)} ETH)`);
        refreshed++;
        continue;
      }

      const adapter = new ethers.Contract(metal.primaryAdapter, ADAPTER_ABI, signer);
      const tx = await adapter.refresh(updateData, { value: fee });
      await tx.wait();
      log("metals", `${metal.symbol} — primary adapter refreshed (tx ${tx.hash})`);
      refreshed++;
    } catch (error) {
      const msg = shortError(error);
      // No new Pyth publish time between ticks — normal when price unchanged.
      if (msg.includes("PublishTimeNotAdvanced")) {
        log("metals", `${metal.symbol} — price unchanged since last refresh, OK`);
        refreshed++;
      } else {
        log("metals", `${metal.symbol} — refresh skipped: ${msg}`);
        skipped++;
      }
    }
  }

  return { refreshed, skipped };
}

module.exports = { refreshMetalOracles, loadMetalAdapters, PYTH_PRICE_IDS };
