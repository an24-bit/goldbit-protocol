/**
 * STEP 46 — Oracle feed registration and validation on Sepolia.
 * Usage: npm run register:feeds-sepolia-v2
 *
 * Registers the approved initial feed set (BTC, ETH, USDC, XAU/GOLD, XAG/SILVER)
 * while deployer still owns OracleManagerV2. Does NOT migrate ownership.
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { getDeploymentsDir, getManifestPath, REPO_ROOT } = require("../lib/v2-paths");

const EXPECTED_CHAIN_ID = 11155111;
const PYTH_SEPOLIA = "0xDd24F84d36BF92C65F92307595335bdFab5Bbd21";
const MAX_CONF_BPS = 500n;
const HERMES_BASE = "https://hermes.pyth.network";

const AGGREGATOR_ABI = [
  "function decimals() view returns (uint8)",
  "function description() view returns (string)",
  "function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)",
];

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
  "function getOracleHealth(bytes32) view returns (tuple(bool,bool,bool,uint256,uint256))",
  "function getPrimaryPrice(bytes32) view returns (uint256)",
  "function getBackupPrice(bytes32) view returns (uint256)",
];

const ADAPTER_ABI = ["function getPriceData() view returns (uint256,uint256)"];

/** Approved initial feed set with candidate upstream sources (verified on-chain before use). */
const APPROVED_ASSETS = [
  {
    asset: "BTC",
    pair: "BTC/USD",
    chainlinkCandidate: "0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43",
    pythPriceId: "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
    pythExpo: -8,
    heartbeat: 3600,
  },
  {
    asset: "ETH",
    pair: "ETH/USD",
    chainlinkCandidate: "0x694AA1769357215DE4FAC081bf1f309aDC325306",
    pythPriceId: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    pythExpo: -8,
    heartbeat: 3600,
  },
  {
    asset: "USDC",
    pair: "USDC/USD",
    chainlinkCandidate: "0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E",
    pythPriceId: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
    pythExpo: -8,
    heartbeat: 3600,
  },
  {
    asset: "GOLD",
    pair: "XAU/USD",
    chainlinkCandidate: null,
    pythPriceId: "0x765d2ba906dbc32ca17cc11f5310a89e9ee1f6420508c63861f2f8ba4ee34bb2",
    pythExpo: null, // read live from Hermes at registration time
    heartbeat: 3600,
  },
  {
    asset: "SILVER",
    pair: "XAG/USD",
    chainlinkCandidate: null,
    pythPriceId: "0xf2fb02c32b055c805e7238d628e5e9dadef274376114eb1f012337cabe93871e",
    pythExpo: null, // read live from Hermes at registration time
    heartbeat: 3600,
  },
];

function formatPrice18(price) {
  return ethers.formatUnits(price, 18);
}

async function fetchHermesUpdate(priceId) {
  const url = `${HERMES_BASE}/v2/updates/price/latest?ids[]=${priceId}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Hermes request failed (${response.status}) for ${priceId}`);
  }
  const payload = await response.json();
  const hex = payload?.binary?.data?.[0];
  const parsedExpo = payload?.parsed?.[0]?.price?.expo;
  if (!hex) {
    throw new Error(`Hermes returned no binary update for ${priceId}`);
  }
  return { updateData: [`0x${hex}`], expo: parsedExpo !== undefined ? Number(parsedExpo) : null };
}

async function pushPythUpdate(signer, priceId) {
  const { updateData } = await fetchHermesUpdate(priceId);
  const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, signer);
  const fee = await pyth.getUpdateFee(updateData);
  const tx = await pyth.updatePriceFeeds(updateData, { value: fee });
  await tx.wait();
  return updateData;
}

async function probeChainlink(provider, address) {
  if (!address) {
    return { available: false, reason: "No native Sepolia Chainlink feed configured" };
  }

  const code = await provider.getCode(address);
  if (!code || code === "0x") {
    return { available: false, reason: "Aggregator address has no bytecode on Sepolia" };
  }

  const aggregator = new ethers.Contract(address, AGGREGATOR_ABI, provider);
  try {
    const [decimals, description, round] = await Promise.all([
      aggregator.decimals(),
      aggregator.description().catch(() => ""),
      aggregator.latestRoundData(),
    ]);
    const [, answer, , updatedAt, answeredInRound] = round;
    if (answer <= 0n) {
      return { available: false, reason: "Latest aggregator answer is non-positive" };
    }
    if (updatedAt === 0n) {
      return { available: false, reason: "Latest aggregator updatedAt is zero" };
    }
    if (answeredInRound < round[0]) {
      return { available: false, reason: "Latest aggregator round is incomplete" };
    }
    return {
      available: true,
      address,
      decimals: Number(decimals),
      description,
      answer,
      updatedAt,
    };
  } catch (error) {
    return { available: false, reason: `Aggregator probe failed: ${error.message}` };
  }
}

async function probePythOnChain(provider, priceId) {
  const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, provider);
  try {
    const price = await pyth.getPriceNoOlderThan(priceId, 3600);
    return {
      available: true,
      price: price.price,
      expo: Number(price.expo),
      publishTime: price.publishTime,
    };
  } catch {
    return { available: false, reason: "No fresh on-chain Pyth price (requires Hermes update)" };
  }
}

async function validateAdapterFeed(provider, adapterAddress, heartbeat, role) {
  const checks = {
    role,
    adapterAddress,
    feedAddressExists: false,
    latestRoundDataReturns: false,
    pricePositive: false,
    timestampValid: false,
    feedNotStale: false,
    decimalsDetected: null,
    latestPrice: null,
    latestTimestamp: null,
    validationResult: "FAILED",
    errors: [],
  };

  if (!adapterAddress) {
    checks.errors.push("Adapter not deployed");
    return checks;
  }

  const code = await provider.getCode(adapterAddress);
  checks.feedAddressExists = code !== "0x";
  if (!checks.feedAddressExists) {
    checks.errors.push("Adapter has no bytecode");
    return checks;
  }

  const block = await provider.getBlock("latest");
  const adapter = new ethers.Contract(adapterAddress, ADAPTER_ABI, provider);

  try {
    const [price, updatedAt] = await adapter.getPriceData();
    checks.latestRoundDataReturns = true;
    checks.latestPrice = price.toString();
    checks.latestTimestamp = updatedAt.toString();
    checks.pricePositive = price > 0n;
    checks.timestampValid = updatedAt > 0n && updatedAt <= BigInt(block.timestamp) + 15n * 60n;
    checks.feedNotStale = BigInt(block.timestamp) <= updatedAt + BigInt(heartbeat);
    checks.decimalsDetected = 18;
  } catch (error) {
    checks.errors.push(`getPriceData reverted: ${error.message}`);
    return checks;
  }

  if (
    checks.feedAddressExists &&
    checks.latestRoundDataReturns &&
    checks.pricePositive &&
    checks.timestampValid &&
    checks.feedNotStale &&
    checks.decimalsDetected !== null
  ) {
    checks.validationResult = "PASSED";
  } else {
    if (!checks.pricePositive) checks.errors.push("Price is not positive");
    if (!checks.timestampValid) checks.errors.push("Timestamp invalid");
    if (!checks.feedNotStale) checks.errors.push(`Feed stale (heartbeat ${heartbeat}s)`);
  }

  return checks;
}

function loadManifest() {
  const manifestPath = path.join(getDeploymentsDir("sepolia-v2"), "feeds.manifest.json");
  return { manifestPath, manifest: JSON.parse(fs.readFileSync(manifestPath, "utf8")) };
}

function updateManifestEntry(manifest, asset, role, patch) {
  const entry = manifest.feeds.find((feed) => feed.asset === asset && feed.role === role);
  if (!entry) return;
  Object.assign(entry, patch);
}

function writeReport(reportPath, content) {
  fs.writeFileSync(reportPath, content);
}

async function main() {
  if (network.name !== "sepolia") {
    throw new Error(`Must run on sepolia (got ${network.name})`);
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}`);
  }

  const [deployer] = await ethers.getSigners();
  const addresses = JSON.parse(fs.readFileSync(getManifestPath("sepolia-v2"), "utf8"));
  const oracleAddress = addresses.contracts.OracleManagerV2;
  const oracle = new ethers.Contract(oracleAddress, ORACLE_ABI, deployer);
  const owner = await oracle.owner();

  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    throw new Error(`Deployer ${deployer.address} is not OracleManagerV2 owner (${owner})`);
  }

  const { manifestPath, manifest } = loadManifest();
  const block = await ethers.provider.getBlock("latest");
  const startedAt = new Date().toISOString();

  const assetResults = [];
  const txLog = [];

  console.log("STEP 46 — Oracle feed registration & validation");
  console.log("OracleManagerV2:", oracleAddress);
  console.log("Deployer:", deployer.address);
  console.log("Block:", block.number);
  console.log("---");

  for (const spec of APPROVED_ASSETS) {
    const assetId = ethers.id(spec.asset);
    const result = {
      asset: spec.asset,
      pair: spec.pair,
      assetId,
      registrationStatus: "SKIPPED",
      skipReason: null,
      primary: null,
      backup: null,
      registrationTx: null,
      oracleValidation: null,
    };

    console.log(`\n[${spec.pair}] probing upstream feeds...`);

    const chainlinkProbe = await probeChainlink(ethers.provider, spec.chainlinkCandidate);
    const pythProbeBefore = await probePythOnChain(ethers.provider, spec.pythPriceId);

    if (!chainlinkProbe.available) {
      console.log(`  Chainlink primary unavailable: ${chainlinkProbe.reason}`);
      updateManifestEntry(manifest, spec.asset, "primary", {
        aggregator: "UNAVAILABLE",
        adapter: "UNAVAILABLE",
        description: `${spec.pair} — no native Sepolia Chainlink feed`,
        validationStatus: "UNAVAILABLE",
        unavailableReason: chainlinkProbe.reason,
        lastVerifiedBlock: block.number,
      });
    }

    let primaryAdapterAddress = null;
    const existingPrimary = manifest.feeds.find(
      (feed) => feed.asset === spec.asset && feed.role === "primary" && feed.adapter?.startsWith("0x")
    );
    const existingBackup = manifest.feeds.find(
      (feed) => feed.asset === spec.asset && feed.role === "backup" && feed.adapter?.startsWith("0x")
    );

    if (existingPrimary?.adapter) {
      primaryAdapterAddress = existingPrimary.adapter;
      console.log(`  Reusing ChainlinkAdapter: ${primaryAdapterAddress}`);
    } else if (chainlinkProbe.available) {
      try {
        const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
        const primaryAdapter = await ChainlinkAdapter.deploy(chainlinkProbe.address);
        await primaryAdapter.waitForDeployment();
        primaryAdapterAddress = await primaryAdapter.getAddress();
        console.log(`  ChainlinkAdapter deployed: ${primaryAdapterAddress}`);
        txLog.push({ asset: spec.asset, role: "primary", adapter: primaryAdapterAddress });
      } catch (error) {
        chainlinkProbe.available = false;
        chainlinkProbe.reason = `ChainlinkAdapter deploy failed: ${error.message}`;
        console.log(`  ChainlinkAdapter deploy failed: ${error.message}`);
        updateManifestEntry(manifest, spec.asset, "primary", {
          aggregator: spec.chainlinkCandidate,
          adapter: "UNAVAILABLE",
          validationStatus: "FAILED",
          unavailableReason: chainlinkProbe.reason,
          lastVerifiedBlock: block.number,
        });
      }
    }

    let backupAdapterAddress = null;
    let pythUpdateData = null;
    let pythProbe = pythProbeBefore;

    if (!pythProbe.available) {
      try {
        console.log("  Pushing Pyth Hermes update...");
        pythUpdateData = await pushPythUpdate(deployer, spec.pythPriceId);
        pythProbe = await probePythOnChain(ethers.provider, spec.pythPriceId);
      } catch (error) {
        pythProbe = { available: false, reason: `Pyth update failed: ${error.message}` };
        console.log(`  Pyth update failed: ${error.message}`);
      }
    }

    if (existingBackup?.adapter) {
      backupAdapterAddress = existingBackup.adapter;
      console.log(`  Reusing PythCacheAdapter: ${backupAdapterAddress}`);
      try {
        const { updateData } = await fetchHermesUpdate(spec.pythPriceId);
        pythUpdateData = updateData;
        const backupContract = new ethers.Contract(backupAdapterAddress, [
          ...ADAPTER_ABI,
          "function refresh(bytes[] calldata updateData) external payable",
        ], deployer);
        const fee = await new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, deployer).getUpdateFee(updateData);
        const refreshTx = await backupContract.refresh(updateData, { value: fee });
        await refreshTx.wait();
        console.log("  PythCacheAdapter cache refreshed");
      } catch (error) {
        console.log(`  Pyth cache refresh warning: ${error.message}`);
      }
    } else if (pythProbe.available) {
      try {
        let resolvedExpo = spec.pythExpo;
        if (!pythUpdateData) {
          const hermes = await fetchHermesUpdate(spec.pythPriceId);
          pythUpdateData = hermes.updateData;
          if (resolvedExpo === null || resolvedExpo === undefined) {
            resolvedExpo = hermes.expo;
          }
        } else if (resolvedExpo === null || resolvedExpo === undefined) {
          const hermes = await fetchHermesUpdate(spec.pythPriceId);
          resolvedExpo = hermes.expo;
        }
        if (resolvedExpo === null || resolvedExpo === undefined) {
          throw new Error(`Could not resolve Pyth exponent for ${spec.asset}`);
        }

        const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
        const backupAdapter = await PythCacheAdapter.deploy(
          PYTH_SEPOLIA,
          spec.pythPriceId,
          resolvedExpo,
          MAX_CONF_BPS
        );
        await backupAdapter.waitForDeployment();
        backupAdapterAddress = await backupAdapter.getAddress();
        console.log(`  PythCacheAdapter deployed: ${backupAdapterAddress}`);

        const backupContract = backupAdapter.connect(deployer);
        const fee = await new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, deployer).getUpdateFee(pythUpdateData);
        const refreshTx = await backupContract.refresh(pythUpdateData, { value: fee });
        await refreshTx.wait();
        console.log("  PythCacheAdapter cache refreshed");
        txLog.push({ asset: spec.asset, role: "backup", adapter: backupAdapterAddress });
      } catch (error) {
        pythProbe = { available: false, reason: `Pyth adapter bootstrap failed: ${error.message}` };
        console.log(`  Pyth adapter bootstrap failed: ${error.message}`);
        updateManifestEntry(manifest, spec.asset, "backup", {
          aggregator: PYTH_SEPOLIA,
          adapter: "UNAVAILABLE",
          validationStatus: "FAILED",
          unavailableReason: pythProbe.reason,
          lastVerifiedBlock: block.number,
        });
      }
    } else {
      console.log(`  Pyth backup unavailable: ${pythProbe.reason}`);
      updateManifestEntry(manifest, spec.asset, "backup", {
        aggregator: PYTH_SEPOLIA,
        adapter: "UNAVAILABLE",
        description: `${spec.pair} Pyth backup`,
        validationStatus: "UNAVAILABLE",
        unavailableReason: pythProbe.reason,
        lastVerifiedBlock: block.number,
      });
    }

    if (!primaryAdapterAddress || !backupAdapterAddress) {
      result.registrationStatus = "NOT_REGISTERED";
      result.skipReason =
        !primaryAdapterAddress && !backupAdapterAddress
          ? "Both primary and backup unavailable"
          : !primaryAdapterAddress
            ? "Primary Chainlink feed unavailable on Sepolia"
            : "Backup Pyth feed unavailable on Sepolia";
      assetResults.push(result);
      console.log(`  Registration skipped: ${result.skipReason}`);
      continue;
    }

    const alreadyRegistered = await oracle.isAssetRegistered(assetId);
    if (alreadyRegistered) {
      result.registrationStatus = "REGISTERED";
      result.registrationTx = "(previously registered)";
      console.log("  Asset already registered — skipping registerAssetFeed");
    } else {
      const registerTx = await oracle.registerAssetFeed(
        assetId,
        primaryAdapterAddress,
        backupAdapterAddress,
        spec.heartbeat,
        0
      );
      const receipt = await registerTx.wait();
      result.registrationStatus = "REGISTERED";
      result.registrationTx = receipt.hash;
      console.log(`  registerAssetFeed tx: ${receipt.hash}`);
    }

    result.primary = await validateAdapterFeed(
      ethers.provider,
      primaryAdapterAddress,
      spec.heartbeat,
      "primary"
    );
    result.backup = await validateAdapterFeed(
      ethers.provider,
      backupAdapterAddress,
      spec.heartbeat,
      "backup"
    );

    const registered = await oracle.isAssetRegistered(assetId);
    let validatedPrice = null;
    let oracleValidation = "FAILED";

    try {
      validatedPrice = await oracle.getValidatedPrice.staticCall(assetId);
      const oracleHealth = await oracle.getOracleHealth(assetId);
      const primaryHealthy = oracleHealth[0];
      const backupHealthy = oracleHealth[1];
      if (registered && validatedPrice > 0n && (primaryHealthy || backupHealthy)) {
        oracleValidation = "PASSED";
      } else {
        oracleValidation = "FAILED (oracle health or price check)";
      }
    } catch (error) {
      oracleValidation = `FAILED (${error.message})`;
    }

    result.oracleValidation = oracleValidation;

    updateManifestEntry(manifest, spec.asset, "primary", {
      aggregator: chainlinkProbe.address,
      adapter: primaryAdapterAddress,
      feedDecimals: chainlinkProbe.decimals,
      description: chainlinkProbe.description || `${spec.pair} Chainlink primary`,
      validationStatus: result.primary.validationResult,
      lastVerifiedBlock: block.number,
    });
    updateManifestEntry(manifest, spec.asset, "backup", {
      aggregator: PYTH_SEPOLIA,
      adapter: backupAdapterAddress,
      feedDecimals: 8,
      description: `${spec.pair} Pyth backup`,
      validationStatus: result.backup.validationResult,
      lastVerifiedBlock: block.number,
    });

    assetResults.push(result);
  }

  const finalBlock = await ethers.provider.getBlock("latest");
  manifest.description =
    "Sepolia V2 oracle feed manifest — STEP 46 registration snapshot. Adapters normalize prices to 18 decimals.";
  manifest.lastUpdated = new Date().toISOString();
  manifest.lastVerifiedBlock = finalBlock.number;
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const snapshot = {
    network: "sepolia",
    chainId: EXPECTED_CHAIN_ID,
    generatedAt: new Date().toISOString(),
    blockNumber: finalBlock.number,
    oracleManager: oracleAddress,
    deployer: deployer.address,
    ownershipMigrated: false,
    assets: assetResults,
    transactions: txLog,
  };

  const snapshotPath = path.join(getDeploymentsDir("sepolia-v2"), "feed-registry-snapshot.json");
  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);

  const registeredAssets = assetResults.filter((item) => item.registrationStatus === "REGISTERED");
  const missingAssets = assetResults.filter((item) => item.registrationStatus === "NOT_REGISTERED");
  const failedFeeds = [];

  for (const item of assetResults) {
    for (const role of ["primary", "backup"]) {
      const feed = item[role];
      if (feed && feed.validationResult === "FAILED") {
        failedFeeds.push({ asset: item.asset, pair: item.pair, role, errors: feed.errors });
      }
    }
    if (item.oracleValidation && String(item.oracleValidation).startsWith("FAILED")) {
      failedFeeds.push({ asset: item.asset, pair: item.pair, role: "oracle", errors: [item.oracleValidation] });
    }
  }

  const allRegisteredFeedsPass =
    registeredAssets.length > 0 &&
    registeredAssets.every(
      (item) =>
        item.primary?.validationResult === "PASSED" &&
        item.backup?.validationResult === "PASSED" &&
        item.oracleValidation === "PASSED"
    );

  const verdict = allRegisteredFeedsPass ? "FEED VALIDATION PASSED" : "FEED VALIDATION FAILED";

  const reportLines = [
    "# STEP 46 — Feed Validation Report",
    "",
    `**Generated:** ${new Date().toISOString()}`,
    `**Network:** Sepolia (chainId ${EXPECTED_CHAIN_ID})`,
    `**OracleManagerV2:** \`${oracleAddress}\``,
    `**Deployer:** \`${deployer.address}\``,
    `**Snapshot block:** ${finalBlock.number}`,
    "",
    "## Scope",
    "",
    "- Oracle configuration only",
    "- No ownership migration",
    "- No governance transfer",
    "- No treasury actions",
    "",
    "## Per-Feed Results",
    "",
  ];

  for (const item of assetResults) {
    for (const role of ["primary", "backup"]) {
      const feed = item[role];
      if (!feed) {
        reportLines.push(`### ${item.pair} — ${role}`);
        reportLines.push("");
        reportLines.push("| Field | Value |");
        reportLines.push("|-------|-------|");
        reportLines.push(`| Asset | ${item.asset} |`);
        reportLines.push(`| Feed address | UNAVAILABLE |`);
        reportLines.push(`| Registration | ${item.registrationStatus} |`);
        if (item.skipReason) reportLines.push(`| Reason | ${item.skipReason} |`);
        reportLines.push("");
        continue;
      }

      reportLines.push(`### ${item.pair} — ${role}`);
      reportLines.push("");
      reportLines.push("| Field | Value |");
      reportLines.push("|-------|-------|");
      reportLines.push(`| Asset | ${item.asset} |`);
      reportLines.push(`| Feed address | \`${feed.adapterAddress}\` |`);
      reportLines.push(`| Decimals | ${feed.decimalsDetected ?? "n/a"} |`);
      reportLines.push(
        `| Latest price | ${feed.latestPrice ? formatPrice18(feed.latestPrice) : "n/a"} (${feed.latestPrice ?? "n/a"} wei) |`
      );
      reportLines.push(`| Latest timestamp | ${feed.latestTimestamp ?? "n/a"} |`);
      reportLines.push(`| Validation result | **${feed.validationResult}** |`);
      if (feed.errors.length) reportLines.push(`| Errors | ${feed.errors.join("; ")} |`);
      reportLines.push("");
    }

    if (item.registrationStatus === "REGISTERED") {
      reportLines.push(`#### ${item.pair} — OracleManager validation`);
      reportLines.push("");
      reportLines.push(`- Registration tx: \`${item.registrationTx}\``);
      reportLines.push(`- Oracle validation: **${item.oracleValidation}**`);
      reportLines.push("");
    }
  }

  reportLines.push("## Summary");
  reportLines.push("");
  reportLines.push(
    `| Registered feeds | ${registeredAssets.map((item) => item.pair).join(", ") || "none"} |`
  );
  reportLines.push(
    `| Missing feeds | ${missingAssets.map((item) => `${item.pair} (${item.skipReason})`).join("; ") || "none"} |`
  );
  reportLines.push(
    `| Failed feeds | ${
      failedFeeds.length
        ? failedFeeds.map((item) => `${item.pair || item.asset}/${item.role}`).join(", ")
        : "none"
    } |`
  );
  reportLines.push("");
  reportLines.push("## Final Verdict");
  reportLines.push("");
  reportLines.push(`**${verdict}**`);
  reportLines.push("");
  reportLines.push("---");
  reportLines.push("*STEP 46 complete. Ownership migration and treasury configuration intentionally not performed.*");

  const reportPath = path.join(REPO_ROOT, "STEP46_FEED_VALIDATION_REPORT.md");
  writeReport(reportPath, `${reportLines.join("\n")}\n`);

  console.log("\n---");
  console.log("Manifest updated:", manifestPath);
  console.log("Snapshot written:", snapshotPath);
  console.log("Report written:", reportPath);
  console.log("Final verdict:", verdict);
  console.log("Registered:", registeredAssets.length, "Missing:", missingAssets.length, "Failed feed checks:", failedFeeds.length);

  if (!allRegisteredFeedsPass) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
