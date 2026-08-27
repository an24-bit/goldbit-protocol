/**
 * Complete the Goldbit mandate asset set on Sepolia.
 *
 * Brings the on-chain protocol into line with the designed basket:
 *   - Registers OracleManagerV2 feeds for the precious-metal sleeves that have
 *     no native Sepolia Chainlink feed (GOLD/XAU, SILVER/XAG, PLATINUM/XPT),
 *     sourcing them from Pyth. Because OracleManagerV2 forbids identical
 *     primary/backup addresses, two distinct PythCacheAdapter instances are
 *     deployed per metal (same upstream feed — testnet single-source; mainnet
 *     will use a Chainlink primary + Pyth backup).
 *   - Registers RulesEngineV2 drawdown sleeves for the VOLATILE mandate assets
 *     (GOLD, SILVER, PLATINUM, BTC, ETH), each starting clean (ACTIVE) at the
 *     current validated price.
 *
 * Deliberately NOT registered as drawdown sleeves:
 *   - USDC     — cash safety reserve (the asset you exit INTO); oracle feed only.
 *   - SOVEREIGN — an allocation bucket (OUSG/bIB01 tokenised bonds), no market
 *                 price feed; tracked by AllocationEngineV2 only.
 *
 * The Pyth exponent for each feed is read live from Hermes rather than
 * hard-coded, which is what previously caused metal adapters to revert.
 *
 * Idempotent: assets already registered are skipped. Safe to re-run.
 *
 * Usage:
 *   npx hardhat run --network sepolia scripts/operator/complete-mandate-assets-sepolia-v2.js
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const EXPECTED_CHAIN_ID = 11155111;
const PYTH_SEPOLIA = "0xDd24F84d36BF92C65F92307595335bdFab5Bbd21";
const HERMES_BASE = "https://hermes.pyth.network";
const MAX_CONF_BPS = 500n;
const METAL_HEARTBEAT = 3600;

const REPO_ROOT = path.resolve(__dirname, "..", "..");
const MANIFEST_PATH = path.join(REPO_ROOT, "deployments", "sepolia-v2", "addresses.json");
const FEEDS_MANIFEST_PATH = path.join(REPO_ROOT, "deployments", "sepolia-v2", "feeds.manifest.json");

// Precious-metal feeds that must be sourced from Pyth on Sepolia.
const METAL_FEEDS = [
  { symbol: "GOLD", pair: "XAU/USD", pythPriceId: "0x765d2ba906dbc32ca17cc11f5310a89e9ee1f6420508c63861f2f8ba4ee34bb2" },
  { symbol: "SILVER", pair: "XAG/USD", pythPriceId: "0xf2fb02c32b055c805e7238d628e5e9dadef274376114eb1f012337cabe93871e" },
  { symbol: "PLATINUM", pair: "XPT/USD", pythPriceId: "0x398e4bbc7cbf89d6648c21e08019d878967677753b3096799595c78f805a34e5" },
];

// Volatile mandate assets that receive a drawdown sleeve. Order is irrelevant.
const SLEEVE_ASSETS = ["GOLD", "SILVER", "PLATINUM", "BTC", "ETH"];

const PYTH_ABI = [
  "function getUpdateFee(bytes[] calldata updateData) view returns (uint256)",
  "function updatePriceFeeds(bytes[] calldata updateData) external payable",
  "function getPriceNoOlderThan(bytes32 id, uint age) view returns (tuple(int64 price,uint64 conf,int32 expo,uint publishTime))",
];

const ORACLE_ABI = [
  "function owner() view returns (address)",
  "function registerAssetFeed(bytes32,address,address,uint256,uint8) external",
  "function isAssetRegistered(bytes32) view returns (bool)",
  "function getValidatedPrice(bytes32) returns (uint256)",
];

const RULES_ABI = [
  "function owner() view returns (address)",
  "function registerAsset(bytes32,uint256) external",
  "function isSleeveRegistered(bytes32) view returns (bool)",
];

const EMERGENCY_ABI = ["function isNormal() view returns (bool)"];

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

async function fetchHermes(priceId) {
  const url = `${HERMES_BASE}/v2/updates/price/latest?ids[]=${priceId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hermes ${res.status} for ${priceId}`);
  const payload = await res.json();
  const hex = payload?.binary?.data?.[0];
  const parsed = payload?.parsed?.[0]?.price;
  if (!hex || !parsed) throw new Error(`Hermes returned no data for ${priceId}`);
  return { updateData: [`0x${hex}`], expo: Number(parsed.expo), price: parsed.price };
}

async function loadManifest() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const c = manifest.contracts;
  for (const name of ["OracleManagerV2", "RulesEngineV2", "EmergencyController"]) {
    if (!c?.[name]) throw new Error(`Manifest missing ${name}`);
  }
  return manifest;
}

function updateFeedsManifest(symbol, primaryAdapter, backupAdapter, expo, block) {
  if (!fs.existsSync(FEEDS_MANIFEST_PATH)) return;
  const manifest = JSON.parse(fs.readFileSync(FEEDS_MANIFEST_PATH, "utf8"));
  const patch = (role, adapter, provider) => {
    const entry = manifest.feeds.find((f) => f.asset === symbol && f.role === role);
    if (!entry) {
      manifest.feeds.push({
        asset: symbol,
        provider,
        role,
        expectedOracle: provider,
        feedDecimals: 18,
        heartbeat: METAL_HEARTBEAT,
        aggregator: PYTH_SEPOLIA,
        adapter,
        pythExpo: expo,
        lastVerifiedBlock: block,
        description: `${symbol} Pyth ${role} (Sepolia single-source)`,
        validationStatus: "PASSED",
      });
      return;
    }
    Object.assign(entry, {
      provider: "pyth",
      expectedOracle: "pyth",
      aggregator: PYTH_SEPOLIA,
      adapter,
      pythExpo: expo,
      feedDecimals: 18,
      lastVerifiedBlock: block,
      validationStatus: "PASSED",
      unavailableReason: undefined,
      description: `${symbol} Pyth ${role} (Sepolia single-source; mainnet: Chainlink primary + Pyth backup)`,
    });
  };
  patch("primary", primaryAdapter, "pyth");
  patch("backup", backupAdapter, "pyth");
  manifest.lastUpdated = new Date().toISOString();
  manifest.lastVerifiedBlock = block;
  fs.writeFileSync(FEEDS_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
}

async function deployPythAdapter(deployer, priceId, expo, label) {
  const Factory = await ethers.getContractFactory("PythCacheAdapter");
  const adapter = await Factory.deploy(PYTH_SEPOLIA, priceId, expo, MAX_CONF_BPS);
  await adapter.waitForDeployment();
  const address = await adapter.getAddress();
  log(`    ${label} PythCacheAdapter deployed: ${address}`);

  const { updateData } = await fetchHermes(priceId);
  const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, deployer);
  const fee = await pyth.getUpdateFee(updateData);
  const refreshTx = await adapter.refresh(updateData, { value: fee });
  await refreshTx.wait();
  log(`    ${label} cache refreshed (tx ${refreshTx.hash})`);
  return address;
}

async function main() {
  if (network.name !== "sepolia") throw new Error(`Must run on sepolia (got ${network.name})`);
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) throw new Error(`Unexpected chainId ${chainId}`);

  const [deployer] = await ethers.getSigners();
  const manifest = await loadManifest();
  const c = manifest.contracts;

  const oracle = new ethers.Contract(c.OracleManagerV2, ORACLE_ABI, deployer);
  const rules = new ethers.Contract(c.RulesEngineV2, RULES_ABI, deployer);
  const emergency = new ethers.Contract(c.EmergencyController, EMERGENCY_ABI, deployer);

  log(`Deployer: ${deployer.address}`);
  log(`Balance: ${ethers.formatEther(await ethers.provider.getBalance(deployer.address))} ETH`);

  const oracleOwner = await oracle.owner();
  const rulesOwner = await rules.owner();
  if (oracleOwner.toLowerCase() !== deployer.address.toLowerCase()) {
    throw new Error(`Deployer is not OracleManagerV2 owner (${oracleOwner})`);
  }
  if (rulesOwner.toLowerCase() !== deployer.address.toLowerCase()) {
    throw new Error(`Deployer is not RulesEngineV2 owner (${rulesOwner})`);
  }
  if (!(await emergency.isNormal())) {
    throw new Error("EmergencyController is not NORMAL — cannot register assets");
  }

  const summary = { feedsRegistered: [], feedsSkipped: [], sleevesRegistered: [], sleevesSkipped: [] };

  // -------------------------------------------------------------------------
  // 1. Register precious-metal oracle feeds (Pyth-sourced).
  // -------------------------------------------------------------------------
  log("=== Oracle feed registration (precious metals) ===");
  for (const metal of METAL_FEEDS) {
    const assetId = ethers.id(metal.symbol);
    log(`[${metal.pair}] ${metal.symbol} (${assetId})`);

    if (await oracle.isAssetRegistered(assetId)) {
      log("  already registered on OracleManagerV2 — skipping");
      summary.feedsSkipped.push(metal.symbol);
      continue;
    }

    const { expo } = await fetchHermes(metal.pythPriceId);
    log(`  live Pyth expo: ${expo}`);

    // Seed the on-chain Pyth price so adapter constructors see a fresh price.
    const seed = await fetchHermes(metal.pythPriceId);
    const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, deployer);
    const seedFee = await pyth.getUpdateFee(seed.updateData);
    const seedTx = await pyth.updatePriceFeeds(seed.updateData, { value: seedFee });
    await seedTx.wait();
    log(`  seeded on-chain Pyth price (tx ${seedTx.hash})`);

    const primaryAdapter = await deployPythAdapter(deployer, metal.pythPriceId, expo, "primary");
    const backupAdapter = await deployPythAdapter(deployer, metal.pythPriceId, expo, "backup");

    const regTx = await oracle.registerAssetFeed(assetId, primaryAdapter, backupAdapter, METAL_HEARTBEAT, 0);
    await regTx.wait();
    log(`  registerAssetFeed tx: ${regTx.hash}`);

    const price = await oracle.getValidatedPrice.staticCall(assetId);
    log(`  validated price: ${ethers.formatUnits(price, 18)} (${price} wei)`);

    const block = await ethers.provider.getBlockNumber();
    updateFeedsManifest(metal.symbol, primaryAdapter, backupAdapter, expo, block);
    summary.feedsRegistered.push({ symbol: metal.symbol, primaryAdapter, backupAdapter, expo });
  }

  // -------------------------------------------------------------------------
  // 2. Register drawdown sleeves for volatile mandate assets.
  // -------------------------------------------------------------------------
  log("=== RulesEngineV2 sleeve registration (volatile assets) ===");
  for (const symbol of SLEEVE_ASSETS) {
    const assetId = ethers.id(symbol);

    if (await rules.isSleeveRegistered(assetId)) {
      log(`[${symbol}] sleeve already registered — skipping`);
      summary.sleevesSkipped.push(symbol);
      continue;
    }
    if (!(await oracle.isAssetRegistered(assetId))) {
      log(`[${symbol}] oracle feed not registered — cannot create sleeve, skipping`);
      summary.sleevesSkipped.push(`${symbol} (no oracle)`);
      continue;
    }

    const price = await oracle.getValidatedPrice.staticCall(assetId);
    if (price === 0n) {
      log(`[${symbol}] validated price is 0 — skipping`);
      summary.sleevesSkipped.push(`${symbol} (zero price)`);
      continue;
    }

    // Start the sleeve clean: high-water mark = current validated price, state ACTIVE.
    const regTx = await rules.registerAsset(assetId, price);
    await regTx.wait();
    log(`[${symbol}] sleeve registered — HWM ${ethers.formatUnits(price, 18)} (tx ${regTx.hash})`);
    summary.sleevesRegistered.push({ symbol, hwm: price.toString() });
  }

  log("=== SUMMARY ===");
  log(`Feeds registered: ${summary.feedsRegistered.map((f) => f.symbol).join(", ") || "none"}`);
  log(`Feeds skipped:    ${summary.feedsSkipped.join(", ") || "none"}`);
  log(`Sleeves registered: ${summary.sleevesRegistered.map((s) => s.symbol).join(", ") || "none"}`);
  log(`Sleeves skipped:    ${summary.sleevesSkipped.join(", ") || "none"}`);

  const snapshotPath = path.join(REPO_ROOT, "deployments", "sepolia-v2", "mandate-completion-snapshot.json");
  fs.writeFileSync(
    snapshotPath,
    `${JSON.stringify(
      {
        network: "sepolia",
        chainId: EXPECTED_CHAIN_ID,
        generatedAt: new Date().toISOString(),
        blockNumber: await ethers.provider.getBlockNumber(),
        deployer: deployer.address,
        ...summary,
        notes: {
          usdc: "Oracle feed only — no drawdown sleeve (cash safety reserve by design).",
          sovereign: "AllocationEngineV2 bucket only (OUSG/bIB01) — no market price feed.",
          metalsSource: "Pyth single-source on Sepolia (no native Chainlink metals feeds); mainnet uses Chainlink primary + Pyth backup.",
          metalsMarketHours: "Metal feeds follow market hours and may be stale outside trading sessions; keeper skips gracefully.",
        },
      },
      null,
      2
    )}\n`
  );
  log(`Snapshot written: ${snapshotPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
