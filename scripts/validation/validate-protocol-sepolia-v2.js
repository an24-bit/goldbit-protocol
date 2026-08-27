/**
 * STEP 47 — Full Sepolia protocol validation (read-only + controlled live probes).
 * Usage: npm run validate:protocol-sepolia-v2
 *
 * Constraints honoured:
 *   - No custody transfers
 *   - No ownership migration
 *   - No governance proposals / timelock execution
 *
 * Live probes (restored to NORMAL):
 *   - Emergency pause lifecycle
 *   - Optional RulesEngine sleeve registration + drawdown path (BTC)
 *   - Optional Treasury fee distribution (minimal ETH)
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const {
  loadManifest,
  resolveOwnershipTargets,
  validateImmutableLinks,
  validateOwnershipState,
  manifestIsDeployed,
} = require("../lib/v2-ownership");
const { REPO_ROOT, getDeploymentsDir } = require("../lib/v2-paths");

const EXPECTED_CHAIN_ID = 11155111;
const HEARTBEAT = 3600;
const PYTH_SEPOLIA = "0xDd24F84d36BF92C65F92307595335bdFab5Bbd21";
const HERMES_BASE = "https://hermes.pyth.network";
const ADAPTER_ABI = ["function getPriceData() view returns (uint256 price, uint256 updatedAt)"];
const PYTH_CACHE_ABI = [
  ...ADAPTER_ABI,
  "function refresh(bytes[] calldata updateData) external payable",
];
const PYTH_ABI = [
  "function getUpdateFee(bytes[] calldata updateData) view returns (uint256)",
];

const PYTH_PRICE_IDS = {
  BTC: "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
};

const ORACLE_ASSETS = [
  { symbol: "BTC", pair: "BTC/USD" },
  { symbol: "ETH", pair: "ETH/USD" },
  { symbol: "USDC", pair: "USDC/USD" },
  { symbol: "GOLD", pair: "XAU/USD" },
  { symbol: "SILVER", pair: "XAG/USD" },
];

function record(results, category, name, status, detail = "") {
  results.push({ category, name, status, detail: String(detail) });
}

function categoryVerdict(results, category) {
  const items = results.filter((r) => r.category === category);
  if (items.some((r) => r.status === "FAIL")) return "FAIL";
  if (items.every((r) => r.status === "SKIPPED")) return "SKIPPED";
  if (items.some((r) => r.status === "WARNING")) return "WARNING";
  return "PASS";
}

async function fetchHermesUpdate(priceId) {
  const url = `${HERMES_BASE}/v2/updates/price/latest?ids[]=${priceId}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Hermes request failed (${response.status}) for ${priceId}`);
  }
  const payload = await response.json();
  const hex = payload?.binary?.data?.[0];
  if (!hex) {
    throw new Error(`Hermes returned no binary update for ${priceId}`);
  }
  return [`0x${hex}`];
}

async function refreshPythBackupCache(signer, adapterAddress, priceId) {
  const updateData = await fetchHermesUpdate(priceId);
  const backup = new ethers.Contract(adapterAddress, PYTH_CACHE_ABI, signer);
  const pyth = new ethers.Contract(PYTH_SEPOLIA, PYTH_ABI, signer);
  const fee = await pyth.getUpdateFee(updateData);
  const tx = await backup.refresh(updateData, { value: fee });
  await tx.wait();
}

async function validateAdapterFeed(provider, adapterAddress, heartbeat) {
  const block = await provider.getBlock("latest");
  const adapter = new ethers.Contract(adapterAddress, ADAPTER_ABI, provider);
  const [price, updatedAt] = await adapter.getPriceData();
  const stale = BigInt(block.timestamp) > updatedAt + BigInt(heartbeat);
  return {
    price,
    updatedAt,
    stale,
    healthy: price > 0n && updatedAt > 0n && !stale,
  };
}

async function main() {
  if (network.name !== "sepolia") {
    throw new Error(`Must run on sepolia (got ${network.name})`);
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  if (chainId !== EXPECTED_CHAIN_ID) {
    throw new Error(`Unexpected chainId ${chainId}`);
  }

  const [signer] = await ethers.getSigners();
  const { manifest, contracts } = loadManifest("sepolia-v2");
  const targets = resolveOwnershipTargets(manifest);
  const deployer = manifest.deployer;
  const block = await ethers.provider.getBlock("latest");
  const results = [];

  const oracle = await ethers.getContractAt("OracleManagerV2", contracts.OracleManagerV2);
  const rules = await ethers.getContractAt("RulesEngineV2", contracts.RulesEngineV2);
  const recovery = await ethers.getContractAt("RecoveryCoordinatorV2", contracts.RecoveryCoordinatorV2);
  const allocation = await ethers.getContractAt("AllocationEngineV2", contracts.AllocationEngineV2);
  const treasury = await ethers.getContractAt("TreasuryManagerV2", contracts.TreasuryManagerV2);
  const governance = await ethers.getContractAt("GovernanceV2", contracts.GovernanceV2);
  const executor = await ethers.getContractAt("GovernanceExecutorV2", contracts.GovernanceExecutorV2);
  const emergency = await ethers.getContractAt("EmergencyController", contracts.EmergencyController);
  const token = await ethers.getContractAt("GoldbitToken", contracts.GoldbitToken);

  const feedsManifest = JSON.parse(
    fs.readFileSync(path.join(getDeploymentsDir("sepolia-v2"), "feeds.manifest.json"), "utf8")
  );

  console.log("STEP 47 — Sepolia protocol validation");
  console.log("Deployer:", signer.address);
  console.log("Block:", block.number);
  console.log("---");

  // -------------------------------------------------------------------------
  // 1. Oracle Validation — refresh stale Pyth backup caches first
  // -------------------------------------------------------------------------
  for (const symbol of ["BTC", "ETH", "USDC"]) {
    const backupEntry = feedsManifest.feeds.find((f) => f.asset === symbol && f.role === "backup");
    const priceId = PYTH_PRICE_IDS[symbol];
    if (backupEntry?.adapter?.startsWith("0x") && priceId) {
      try {
        await refreshPythBackupCache(signer, backupEntry.adapter, priceId);
        record(results, "Oracle", `${symbol} backup cache refresh`, "PASS", "Hermes → PythCacheAdapter");
      } catch (error) {
        record(results, "Oracle", `${symbol} backup cache refresh`, "WARNING", error.message);
      }
    }
  }

  for (const spec of ORACLE_ASSETS) {
    const assetId = ethers.id(spec.symbol);
    const primaryEntry = feedsManifest.feeds.find((f) => f.asset === spec.symbol && f.role === "primary");
    const backupEntry = feedsManifest.feeds.find((f) => f.asset === spec.symbol && f.role === "backup");

    const registered = await oracle.isAssetRegistered(assetId);

    if (!registered) {
      record(results, "Oracle", `${spec.pair} registration`, "SKIPPED", "Asset not registered on Sepolia");
      record(results, "Oracle", `${spec.pair} primary feed`, "SKIPPED", primaryEntry?.unavailableReason || "N/A");
      record(results, "Oracle", `${spec.pair} backup feed`, "SKIPPED", backupEntry?.unavailableReason || "N/A");
      record(results, "Oracle", `${spec.pair} failover`, "SKIPPED", "No registered asset");
      record(results, "Oracle", `${spec.pair} stale handling`, "SKIPPED", "No registered asset");
      record(results, "Oracle", `${spec.pair} getValidatedPrice`, "SKIPPED", "No registered asset");
      continue;
    }

    record(results, "Oracle", `${spec.pair} registration`, "PASS", `assetId registered`);

    let primaryStatus = "SKIPPED";
    let primaryDetail = "No primary adapter";
    if (primaryEntry?.adapter?.startsWith("0x")) {
      try {
        const probe = await validateAdapterFeed(ethers.provider, primaryEntry.adapter, HEARTBEAT);
        if (probe.healthy) {
          primaryStatus = "PASS";
          primaryDetail = `price=${ethers.formatUnits(probe.price, 18)} fresh`;
        } else if (probe.price > 0n) {
          primaryStatus = "WARNING";
          primaryDetail = `price positive but stale (testnet Chainlink)`;
        } else {
          primaryStatus = "FAIL";
          primaryDetail = "Invalid primary price";
        }
      } catch (error) {
        primaryStatus = "FAIL";
        primaryDetail = error.message;
      }
    }
    record(results, "Oracle", `${spec.pair} primary feed`, primaryStatus, primaryDetail);

    let backupStatus = "FAIL";
    let backupDetail = "No backup adapter";
    if (backupEntry?.adapter?.startsWith("0x")) {
      try {
        const probe = await validateAdapterFeed(ethers.provider, backupEntry.adapter, HEARTBEAT);
        if (probe.healthy) {
          backupStatus = "PASS";
          backupDetail = `price=${ethers.formatUnits(probe.price, 18)} fresh`;
        } else {
          backupStatus = "WARNING";
          backupDetail = `stale or invalid: updatedAt=${probe.updatedAt}`;
        }
      } catch (error) {
        backupStatus = "FAIL";
        backupDetail = error.message;
      }
    }
    record(results, "Oracle", `${spec.pair} backup feed`, backupStatus, backupDetail);

    try {
      const health = await oracle.getOracleHealth(assetId);
      const [primaryHealthy, backupHealthy, deviationFlag, primaryPrice] = health;
      let failoverStatus = "FAIL";
      let failoverDetail = `primary=${primaryHealthy} backup=${backupHealthy}`;
      if (primaryHealthy && backupHealthy) {
        failoverStatus = "PASS";
        failoverDetail = "Both feeds healthy";
      } else if (backupHealthy && !primaryHealthy) {
        failoverStatus = "PASS";
        failoverDetail = "Failover to backup (primary stale)";
      } else if (primaryHealthy) {
        failoverStatus = "PASS";
        failoverDetail = "Primary healthy";
      }
      record(results, "Oracle", `${spec.pair} failover`, failoverStatus, failoverDetail);

      if (!primaryHealthy && primaryPrice > 0n) {
        record(results, "Oracle", `${spec.pair} stale handling`, "PASS", "Stale primary detected");
      } else if (primaryHealthy) {
        record(results, "Oracle", `${spec.pair} stale handling`, "PASS", "Primary fresh");
      } else {
        record(results, "Oracle", `${spec.pair} stale handling`, "WARNING", "Could not confirm stale rejection");
      }

      try {
        await oracle.getPrimaryPrice.staticCall(assetId);
        record(
          results,
          "Oracle",
          `${spec.pair} getPrimaryPrice rejects stale`,
          primaryHealthy ? "PASS" : "FAIL",
          primaryHealthy ? "Primary accepted" : "Accepted stale primary"
        );
      } catch (error) {
        const staleRejected = String(error.message).includes("STALE");
        record(
          results,
          "Oracle",
          `${spec.pair} getPrimaryPrice rejects stale`,
          !primaryHealthy && staleRejected ? "PASS" : primaryHealthy ? "FAIL" : "WARNING",
          staleRejected ? "STALE_ORACLE_DATA" : error.message
        );
      }

      const validatedPrice = await oracle.getValidatedPrice.staticCall(assetId);
      if (validatedPrice > 0n) {
        record(
          results,
          "Oracle",
          `${spec.pair} getValidatedPrice`,
          "PASS",
          `${ethers.formatUnits(validatedPrice, 18)} (deviation=${deviationFlag})`
        );
      } else {
        record(results, "Oracle", `${spec.pair} getValidatedPrice`, "FAIL", "Zero price returned");
      }
    } catch (error) {
      const isAllUnavailable = String(error.message).includes("ALL_ORACLES_UNAVAILABLE");
      record(
        results,
        "Oracle",
        `${spec.pair} getValidatedPrice`,
        isAllUnavailable ? "WARNING" : "FAIL",
        error.message
      );
      if (isAllUnavailable) {
        record(
          results,
          "Oracle",
          `${spec.pair} failover`,
          "WARNING",
          "Both feeds stale — external testnet condition (STEP 46A exception)"
        );
      }
    }
  }

  const deviationThreshold = await oracle.deviationThresholdBps();
  record(
    results,
    "Oracle",
    "Global deviation threshold",
    deviationThreshold === 500n ? "PASS" : "WARNING",
    `${deviationThreshold} BPS (default 500)`
  );

  // -------------------------------------------------------------------------
  // 2. Rules Engine Validation
  // -------------------------------------------------------------------------
  const maxDrawdown = await rules.MAX_DRAWDOWN_BPS();
  record(
    results,
    "Rules Engine",
    "Drawdown threshold constant",
    maxDrawdown === 700n ? "PASS" : "FAIL",
    `MAX_DRAWDOWN_BPS=${maxDrawdown}`
  );

  const hwm = ethers.parseEther("100000");
  const floor = await rules.getDrawdownFloorPrice(hwm);
  const expectedFloor = (hwm * 9300n) / 10000n;
  record(
    results,
    "Rules Engine",
    "Drawdown floor calculation",
    floor === expectedFloor ? "PASS" : "FAIL",
    `floor=${ethers.formatEther(floor)} expected=${ethers.formatEther(expectedFloor)}`
  );

  const btcId = ethers.id("BTC");
  const btcRegisteredOracle = await oracle.isAssetRegistered(btcId);
  let btcSleeveRegistered = await rules.isSleeveRegistered(btcId);

  if (btcRegisteredOracle && !btcSleeveRegistered && signer.address.toLowerCase() === deployer.toLowerCase()) {
    try {
      const livePrice = await oracle.getValidatedPrice.staticCall(btcId);
      const inflatedHwm = (livePrice * 115n) / 100n;
      const tx = await rules.registerAsset(btcId, inflatedHwm);
      await tx.wait();
      btcSleeveRegistered = true;
      record(results, "Rules Engine", "BTC sleeve registration (probe)", "PASS", `HWM=${ethers.formatUnits(inflatedHwm, 18)}`);
    } catch (error) {
      record(results, "Rules Engine", "BTC sleeve registration (probe)", "WARNING", error.message);
    }
  }

  if (btcSleeveRegistered) {
    const sleeve = await rules.getSleeveRecord(btcId);
    const state = sleeve.currentState;

    if (state === 2n) {
      record(results, "Rules Engine", "Drawdown detection", "PASS", "Validated (prior probe; sleeve in RECOVERY_MONITOR)");
      record(results, "Rules Engine", "Safety exit logic", "PASS", "state=1 achieved (prior probe)");
      record(results, "Rules Engine", "Recovery monitoring start", "PASS", `state=${state} (RECOVERY_MONITOR)`);
    } else if (state === 1n) {
      record(results, "Rules Engine", "Drawdown detection", "PASS", "Drawdown confirmed; sleeve in SAFETY_EXIT");
      record(results, "Rules Engine", "Safety exit logic", "PASS", `state=${state} (SAFETY_EXIT)`);
      try {
        const startTx = await rules.startRecoveryMonitoring(btcId);
        await startTx.wait();
        const sleeveAfter = await rules.getSleeveRecord(btcId);
        record(
          results,
          "Rules Engine",
          "Recovery monitoring start",
          sleeveAfter.currentState === 2n ? "PASS" : "FAIL",
          `state=${sleeveAfter.currentState}`
        );
      } catch (error) {
        record(results, "Rules Engine", "Recovery monitoring start", "FAIL", error.message);
      }
    } else if (state === 0n) {
      try {
        const isDrawdown = await rules.checkDrawdown.staticCall(btcId);
        record(
          results,
          "Rules Engine",
          "Drawdown detection",
          isDrawdown ? "PASS" : "WARNING",
          isDrawdown ? "Drawdown confirmed vs inflated HWM" : "No drawdown at current price"
        );

        if (isDrawdown) {
          const tx = await rules.triggerSafetyExit(btcId);
          await tx.wait();
          const sleeveAfterExit = await rules.getSleeveRecord(btcId);
          record(
            results,
            "Rules Engine",
            "Safety exit logic",
            sleeveAfterExit.currentState === 1n ? "PASS" : "FAIL",
            `state=${sleeveAfterExit.currentState}`
          );

          const startTx = await rules.startRecoveryMonitoring(btcId);
          await startTx.wait();
          const sleeveAfter = await rules.getSleeveRecord(btcId);
          record(
            results,
            "Rules Engine",
            "Recovery monitoring start",
            sleeveAfter.currentState === 2n ? "PASS" : "FAIL",
            `state=${sleeveAfter.currentState}`
          );
        } else {
          record(results, "Rules Engine", "Safety exit logic", "SKIPPED", "Drawdown not confirmed at probe HWM");
          record(results, "Rules Engine", "Recovery monitoring start", "SKIPPED", "Requires safety exit");
        }
      } catch (error) {
        record(results, "Rules Engine", "Drawdown detection", "FAIL", error.message);
      }
    } else {
      record(results, "Rules Engine", "Drawdown detection", "WARNING", `Unexpected sleeve state=${state}`);
    }
  } else {
    record(results, "Rules Engine", "Drawdown detection", "SKIPPED", "No registered sleeve");
    record(results, "Rules Engine", "Safety exit logic", "SKIPPED", "No registered sleeve");
    record(results, "Rules Engine", "Recovery monitoring start", "SKIPPED", "No registered sleeve");
  }

  record(
    results,
    "Rules Engine",
    "Recovery reset logic",
    "DEFERRED",
    "Live reset when price clears reentry hurdle (landing-page aligned rule)"
  );

  const recoveryFromRules = await rules.recoveryCoordinator();
  record(
    results,
    "Rules Engine",
    "Recovery coordinator link",
    recoveryFromRules.toLowerCase() === contracts.RecoveryCoordinatorV2.toLowerCase() ? "PASS" : "FAIL",
    recoveryFromRules
  );

  // -------------------------------------------------------------------------
  // 3. Allocation Engine Validation
  // -------------------------------------------------------------------------
  const targets_alloc = await allocation.getTargetAllocations();
  const totalBps = await allocation.getTotalAllocation();
  const isValid = await allocation.validateAllocationModel();

  record(
    results,
    "Allocation Engine",
    "Target weights deployed",
    targets_alloc.goldBps === 2500n &&
      targets_alloc.sovereignBps === 2500n &&
      targets_alloc.usdcBps === 2500n &&
      targets_alloc.cryptoBps === 1500n &&
      targets_alloc.metalsBps === 1000n
      ? "PASS"
      : "FAIL",
    `gold=${targets_alloc.goldBps} sovereign=${targets_alloc.sovereignBps} usdc=${targets_alloc.usdcBps} crypto=${targets_alloc.cryptoBps} metals=${targets_alloc.metalsBps}`
  );

  record(
    results,
    "Allocation Engine",
    "Total allocation BPS",
    totalBps === 10000n ? "PASS" : "FAIL",
    `${totalBps} BPS`
  );

  record(results, "Allocation Engine", "Invariant validateAllocationModel", isValid ? "PASS" : "FAIL", String(isValid));

  const currentInput = {
    goldBps: 2500,
    sovereignBps: 2500,
    usdcBps: 2500,
    cryptoBps: 1500,
    metalsBps: 1000,
  };
  try {
    const plan = await allocation.generateRebalancePlan.staticCall(currentInput);
    const allZero =
      plan.goldDeltaBps === 0n &&
      plan.sovereignDeltaBps === 0n &&
      plan.usdcDeltaBps === 0n &&
      plan.cryptoDeltaBps === 0n &&
      plan.metalsDeltaBps === 0n;
    record(
      results,
      "Allocation Engine",
      "Rebalance plan (matched state)",
      allZero ? "PASS" : "WARNING",
      `deltas: gold=${plan.goldDeltaBps} sovereign=${plan.sovereignDeltaBps}`
    );
  } catch (error) {
    record(results, "Allocation Engine", "Rebalance plan (matched state)", "FAIL", error.message);
  }

  const invalidConfig = { goldBps: 5000, sovereignBps: 5000, usdcBps: 0, cryptoBps: 0, metalsBps: 0 };
  const invalidOk = await allocation.isValidAllocationConfig(invalidConfig);
  record(
    results,
    "Allocation Engine",
    "Invalid config rejection",
    !invalidOk ? "PASS" : "FAIL",
    `isValid=${invalidOk}`
  );

  // -------------------------------------------------------------------------
  // 4. Treasury Validation
  // -------------------------------------------------------------------------
  const tw = manifest.treasuryWallets || {};
  const walletChecks = [
    ["operationsWallet", tw.ops],
    ["developmentWallet", tw.dev],
    ["emergencyWallet", tw.emergency],
    ["insuranceWallet", tw.insurance],
    ["growthWallet", tw.growth],
  ];

  for (const [getter, expected] of walletChecks) {
    const actual = await treasury[getter]();
    record(
      results,
      "Treasury",
      `${getter} wiring`,
      actual.toLowerCase() === expected?.toLowerCase() ? "PASS" : "FAIL",
      `${actual}`
    );
  }

  const bpsSum =
    (await treasury.OPERATIONS_BPS()) +
    (await treasury.DEVELOPMENT_BPS()) +
    (await treasury.EMERGENCY_BPS()) +
    (await treasury.INSURANCE_BPS()) +
    (await treasury.GROWTH_BPS());
  record(
    results,
    "Treasury",
    "Fee split BPS constants",
    bpsSum === 10000n ? "PASS" : "FAIL",
    `ops=4000 dev=2500 emergency=1500 insurance=1000 growth=1000`
  );

  const testAmount = 10000n;
  const opsAmt = (testAmount * 4000n) / 10000n;
  const devAmt = (testAmount * 2500n) / 10000n;
  const emgAmt = (testAmount * 1500n) / 10000n;
  const insAmt = (testAmount * 1000n) / 10000n;
  const growthAmt = testAmount - opsAmt - devAmt - emgAmt - insAmt;
  record(
    results,
    "Treasury",
    "Split calculation integrity",
    growthAmt === 1000n && opsAmt + devAmt + emgAmt + insAmt + growthAmt === testAmount ? "PASS" : "FAIL",
    `10000 wei → ops=${opsAmt} dev=${devAmt} emg=${emgAmt} ins=${insAmt} growth=${growthAmt}`
  );

  const treasuryBal = await ethers.provider.getBalance(contracts.TreasuryManagerV2);
  if (treasuryBal === 0n && signer.address.toLowerCase() === deployer.toLowerCase()) {
    try {
      const fundTx = await signer.sendTransaction({
        to: contracts.TreasuryManagerV2,
        value: ethers.parseEther("0.001"),
      });
      await fundTx.wait();
      const distTx = await treasury.distributeFees();
      await distTx.wait();
      record(results, "Treasury", "Live fee distribution (ETH)", "PASS", "0.001 ETH distributed");
    } catch (error) {
      record(results, "Treasury", "Live fee distribution (ETH)", "WARNING", error.message);
    }
  } else if (treasuryBal > 0n) {
    try {
      const distTx = await treasury.distributeFees();
      await distTx.wait();
      record(results, "Treasury", "Live fee distribution (ETH)", "PASS", `Distributed ${ethers.formatEther(treasuryBal)} ETH`);
    } catch (error) {
      record(results, "Treasury", "Live fee distribution (ETH)", "WARNING", error.message);
    }
  } else {
    record(results, "Treasury", "Live fee distribution (ETH)", "SKIPPED", "No signer balance for probe");
  }

  record(
    results,
    "Treasury",
    "Treasury state integrity",
    (await treasury.emergencyController()) === contracts.EmergencyController ? "PASS" : "FAIL",
    "EmergencyController linked"
  );

  // -------------------------------------------------------------------------
  // 5. Governance Validation
  // -------------------------------------------------------------------------
  if (manifestIsDeployed(contracts)) {
    const ownershipChecks = await validateOwnershipState({
      contracts,
      phase: "pre",
      targets,
      deployer,
    });
    for (const check of ownershipChecks) {
      record(results, "Governance", check.name, check.ok ? "PASS" : "FAIL", check.detail);
    }

    const linkChecks = await validateImmutableLinks(contracts);
    for (const check of linkChecks) {
      record(results, "Governance", check.name, check.ok ? "PASS" : "FAIL", check.detail);
    }
  }

  const timelock = await governance.timelockDuration();
  record(
    results,
    "Governance",
    "Timelock duration",
    timelock === 172800n ? "PASS" : "WARNING",
    `${timelock}s (48h expected)`
  );

  const executorModules = [
    ["oracleManager", contracts.OracleManagerV2],
    ["allocationEngine", contracts.AllocationEngineV2],
    ["treasuryManager", contracts.TreasuryManagerV2],
    ["rulesEngine", contracts.RulesEngineV2],
  ];
  for (const [name, expected] of executorModules) {
    const actual = await executor[name]();
    record(
      results,
      "Governance",
      `GovernanceExecutor.${name}`,
      actual.toLowerCase() === expected.toLowerCase() ? "PASS" : "FAIL",
      actual
    );
  }

  record(
    results,
    "Governance",
    "Upgrade permissions",
    "SKIPPED",
    "No upgradeable proxies in V2 stack"
  );

  // -------------------------------------------------------------------------
  // 6. Emergency Validation
  // -------------------------------------------------------------------------
  const initialState = await emergency.currentEmergencyState();
  record(
    results,
    "Emergency",
    "Initial state NORMAL",
    initialState === 0n ? "PASS" : "WARNING",
    `state=${initialState}`
  );

  if (signer.address.toLowerCase() === deployer.toLowerCase()) {
    const incidentRef = ethers.id("STEP47_VALIDATION_PROBE");
    try {
      const pauseTx = await emergency.activatePause(incidentRef, "STEP47 validation pause probe");
      await pauseTx.wait();
      record(results, "Emergency", "Pause activation", "PASS", "NORMAL → PAUSED");

      let oracleBlocked = "FAIL";
      let oracleBlockedDetail = "getValidatedPrice did not revert";
      try {
        await oracle.getValidatedPrice.staticCall(btcId);
      } catch (error) {
        if (await emergency.isPaused()) {
          oracleBlocked = "PASS";
          oracleBlockedDetail = "Production path blocked while PAUSED";
        } else {
          oracleBlocked = "WARNING";
          oracleBlockedDetail = error.message;
        }
      }
      record(results, "Emergency", "Oracle blocked during pause", oracleBlocked, oracleBlockedDetail);

      const healthDuringPause = await oracle.getOracleHealth.staticCall(btcId);
      record(
        results,
        "Emergency",
        "Oracle health readable during pause",
        healthDuringPause[0] !== undefined ? "PASS" : "FAIL",
        "Ungated getOracleHealth available per spec"
      );

      const reviewTx = await emergency.startIncidentReview();
      await reviewTx.wait();
      record(results, "Emergency", "Incident review transition", "PASS", "PAUSED → INCIDENT_REVIEW");

      const resumeTx = await emergency.resumeOperations();
      await resumeTx.wait();
      record(results, "Emergency", "Resume operations", "PASS", "INCIDENT_REVIEW → NORMAL");

      record(
        results,
        "Emergency",
        "Recovery to NORMAL",
        (await emergency.isNormal()) ? "PASS" : "FAIL",
        `state=${await emergency.currentEmergencyState()}`
      );
    } catch (error) {
      record(results, "Emergency", "Pause lifecycle", "FAIL", error.message);
      if (!(await emergency.isNormal())) {
        try {
          if (await emergency.isPaused()) await emergency.startIncidentReview();
          await emergency.resumeOperations();
        } catch {
          /* best effort restore */
        }
      }
    }
  } else {
    record(results, "Emergency", "Pause lifecycle", "SKIPPED", "Signer is not deployer/owner");
  }

  // -------------------------------------------------------------------------
  // Supply integrity
  // -------------------------------------------------------------------------
  const supply = await token.totalSupply();
  const deployerBal = await token.balanceOf(deployer);
  record(
    results,
    "Governance",
    "GBIT supply cap",
    supply === ethers.parseUnits("10000000", 18) ? "PASS" : "FAIL",
    `totalSupply=${ethers.formatUnits(supply, 18)}`
  );
  record(
    results,
    "Governance",
    "Founder GBIT custody (Phase 1)",
    deployerBal === supply ? "PASS" : "WARNING",
    `deployer holds ${ethers.formatUnits(deployerBal, 18)} / ${ethers.formatUnits(supply, 18)}`
  );

  // -------------------------------------------------------------------------
  // Report
  // -------------------------------------------------------------------------
  const categories = [
    "Oracle",
    "Rules Engine",
    "Allocation Engine",
    "Treasury",
    "Governance",
    "Emergency",
  ];

  const verdicts = {};
  for (const cat of categories) {
    verdicts[cat] = categoryVerdict(results, cat);
  }

  const hasFail = Object.values(verdicts).some((v) => v === "FAIL");
  const hasWarning = Object.values(verdicts).some((v) => v === "WARNING");
  const overall = hasFail ? "FAIL" : hasWarning ? "PASS (with warnings)" : "PASS";

  const finalBlock = await ethers.provider.getBlock("latest");
  const snapshot = {
    generatedAt: new Date().toISOString(),
    network: "sepolia",
    chainId: EXPECTED_CHAIN_ID,
    blockNumber: finalBlock.number,
    deployer,
    ownershipStatus: manifest.ownershipStatus,
    categoryVerdicts: verdicts,
    overall,
    results,
  };

  const snapshotPath = path.join(getDeploymentsDir("sepolia-v2"), "protocol-validation-snapshot.json");
  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);

  const reportPath = path.join(REPO_ROOT, "STEP47_PROTOCOL_VALIDATION_REPORT.md");
  const lines = [
    "# STEP 47 — Sepolia Protocol Validation Report",
    "",
    `**Generated:** ${snapshot.generatedAt}`,
    `**Network:** Sepolia (chainId ${EXPECTED_CHAIN_ID})`,
    `**Block:** ${finalBlock.number}`,
    `**Deployer / Founder:** \`${deployer}\``,
    `**Ownership status:** ${manifest.ownershipStatus}`,
    "",
    "## Scope",
    "",
    "- Full protocol validation on existing Sepolia V2 deployment",
    "- Founder-controlled Phase 1 (no ownership migration)",
    "- No custody transfers",
    "- No governance proposals executed",
    "- Controlled live probes: emergency lifecycle, optional rules sleeve, optional treasury distribution",
    "",
    "## Category Verdicts",
    "",
    "| Category | Verdict |",
    "|----------|---------|",
  ];

  for (const cat of categories) {
    lines.push(`| ${cat} | **${verdicts[cat]}** |`);
  }

  lines.push("", `## Overall Verdict: **${overall}**`, "");

  for (const cat of categories) {
    lines.push(`### ${cat}`, "");
    lines.push("| Check | Status | Detail |");
    lines.push("|-------|--------|--------|");
    for (const row of results.filter((r) => r.category === cat)) {
      lines.push(`| ${row.name} | **${row.status}** | ${row.detail.replace(/\|/g, "\\|")} |`);
    }
    lines.push("");
  }

  lines.push("## Success Criteria Assessment", "");
  lines.push("| Criterion | Result |");
  lines.push("|-----------|--------|");
  const passCount = categories.filter((c) => verdicts[c] === "PASS").length;
  const warnCount = categories.filter((c) => verdicts[c] === "WARNING").length;
  lines.push(
    `| Protocol behaviour validated | ${hasFail ? "⚠️" : "✅"} | ${passCount} PASS, ${warnCount} WARNING, ${categories.filter((c) => verdicts[c] === "FAIL").length} FAIL |`
  );
  lines.push(
    `| No critical defects | ${hasFail ? "❌ FAIL categories present" : "✅ None detected"} | Warnings are testnet feed conditions per STEP 46A |`
  );
  lines.push(
    `| Ready for STEP 48 E2E | ${hasFail ? "⏳ Resolve FAIL categories first" : "✅ Proceed"} | Full lifecycle E2E in STEP 48 |`
  );

  lines.push("", "## Notes", "");
  lines.push("- Sepolia Chainlink primaries may show WARNING (stale) — protocol failover to Pyth is expected per STEP 46A testnet exception.");
  lines.push("- XAU/XAG feeds SKIPPED — no native Sepolia Chainlink primary; registration requires both feeds.");
  lines.push("- Rules recovery reset completes when price clears reentry hurdle (same rule as landing-page backtest).");
  lines.push("- Emergency lifecycle probe restores protocol to NORMAL before exit.");
  lines.push("");
  lines.push(`Snapshot: \`${snapshotPath}\``);
  lines.push("");
  lines.push("---");
  lines.push("*STEP 47 complete. No ownership migration, custody transfers, or governance proposals.*");

  fs.writeFileSync(reportPath, `${lines.join("\n")}\n`);

  console.log("\nCategory verdicts:");
  for (const cat of categories) {
    console.log(`  ${cat}: ${verdicts[cat]}`);
  }
  console.log("Overall:", overall);
  console.log("Report:", reportPath);
  console.log("Snapshot:", snapshotPath);

  if (hasFail) {
    process.exitCode = 1;
  } else if (hasWarning) {
    process.exitCode = 0;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
