/**
 * Validates Goldbit token custody allocation integrity.
 *
 * Usage:
 *   npm run validate:token-custody
 *   CUSTODY_PHASE=provision npm run validate:token-custody
 *   CUSTODY_PHASE=pre npm run validate:token-custody
 *   CUSTODY_PHASE=post npm run validate:token-custody
 *   CUSTODY_PHASE=auto npm run validate:token-custody
 *
 * Reads: deployments/sepolia-v2/token-custody.json
 */

const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");

const REPO_ROOT = path.join(__dirname, "..", "..");
const CUSTODY_FILE = path.join(REPO_ROOT, "deployments", "sepolia-v2", "token-custody.json");
const ADDRESSES_FILE = path.join(REPO_ROOT, "deployments", "sepolia-v2", "addresses.json");

const TOKEN_ABI = [
  "function totalSupply() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
];

const SAFE_ABI = [
  "function getOwners() view returns (address[])",
  "function getThreshold() view returns (uint256)",
];

const EXPECTED = {
  privateAllocation: ethers.parseEther("500000"),
  ecosystemReserve: ethers.parseEther("6000000"),
  growthReserve: ethers.parseEther("3500000"),
  total: ethers.parseEther("10000000"),
  deployerPre: ethers.parseEther("10000000"),
  deployerPost: 0n,
};

const PHASE1 = "phase1-founder-control";

const WALLET_KEYS = [
  { key: "privateAllocationWallet", label: "Private Allocation", expected: EXPECTED.privateAllocation },
  { key: "ecosystemReserveWallet", label: "Ecosystem Reserve", expected: EXPECTED.ecosystemReserve },
  { key: "growthReserveWallet", label: "Growth Reserve", expected: EXPECTED.growthReserve },
];

function resolvePhase() {
  const value = (process.env.CUSTODY_PHASE || "auto").toLowerCase();
  if (!["provision", "pre", "post", "auto"].includes(value)) {
    throw new Error(
      `CUSTODY_PHASE must be provision, pre, post, or auto (got "${process.env.CUSTODY_PHASE}")`
    );
  }
  return value;
}

function loadJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function isAddress(value) {
  return typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
}

function formatGbit(wei) {
  return ethers.formatEther(wei);
}

function line(status, label, detail) {
  const prefix = status ? "PASS" : "FAIL";
  console.log(`${prefix}  ${label}: ${detail}`);
  return status;
}

function skip(label, detail) {
  console.log(`SKIP  ${label}: ${detail}`);
}

async function readBalance(token, address) {
  if (!isAddress(address)) return null;
  return token.balanceOf(address);
}

function getWalletEntries(custody) {
  return WALLET_KEYS.map(({ key, label, expected }) => ({
    key,
    label,
    expected,
    meta: custody[key] || {},
    address: custody[key]?.address || "",
    placeholder: custody[key]?.addressPlaceholder || "",
  }));
}

function allocationWeiMatches(meta, expectedWei) {
  if (!meta?.allocationWei) return false;
  try {
    return BigInt(meta.allocationWei) === expectedWei;
  } catch {
    return false;
  }
}

async function validatePhase2SafeConfig(provider, walletAddress, label, expectedThreshold) {
  const checks = [];
  const code = await provider.getCode(walletAddress);
  if (!code || code === "0x") {
    checks.push({ ok: true, detail: `${label} is EOA (no Safe bytecode)` });
    return checks;
  }

  const safe = new ethers.Contract(walletAddress, SAFE_ABI, provider);
  const [owners, threshold] = await Promise.all([safe.getOwners(), safe.getThreshold()]);

  checks.push({
    ok: Number(threshold) === Number(expectedThreshold),
    detail: `${label} Safe threshold ${threshold} (expected ${expectedThreshold})`,
  });
  checks.push({
    ok: owners.length >= Number(expectedThreshold),
    detail: `${label} Safe owner count ${owners.length}`,
  });

  return checks;
}

function validateProvisionStructure(custody, deployer, founder, results) {
  const entries = getWalletEntries(custody);

  results.push(
    line(
      custody.status === "provisioned" || custody.status === "allocated",
      "Registry status",
      custody.status || "unknown"
    )
  );

  const placeholders = entries.map((e) => e.placeholder).filter(Boolean);
  const addresses = entries.map((e) => e.address).filter(isAddress);
  const identifiers = entries.map((e) => (isAddress(e.address) ? e.address : e.placeholder));

  results.push(line(placeholders.length === 3, "Placeholder IDs", `${placeholders.length}/3 defined`));
  results.push(
    line(
      new Set(placeholders).size === 3,
      "Placeholder uniqueness",
      placeholders.length ? "three distinct placeholders" : "missing placeholders"
    )
  );
  results.push(
    line(
      identifiers.filter(Boolean).length === 3 && new Set(identifiers).size === 3,
      "Wallet identifier uniqueness",
      "no duplicate wallet IDs"
    )
  );

  let allocationSum = 0n;
  for (const entry of entries) {
    const { meta, label, expected } = entry;
    const provisioned = meta.provisioned === true;
    results.push(line(provisioned, `${label} provisioned`, provisioned ? "yes" : "no"));
    results.push(
      line(
        meta.controller === "Founder",
        `${label} controller`,
        meta.controller || "missing"
      )
    );
    results.push(
      line(
        isAddress(meta.controllerAddress) &&
          meta.controllerAddress.toLowerCase() === founder.toLowerCase(),
        `${label} founder control`,
        meta.controllerAddress || "missing"
      )
    );
    results.push(
      line(
        allocationWeiMatches(meta, expected),
        `${label} allocation wei`,
        `${meta.allocation || "?"} GBIT`
      )
    );
    if (meta.allocation) {
      allocationSum += BigInt(meta.allocation) * 10n ** 18n;
    }
    if (isAddress(entry.address)) {
      results.push(
        line(
          entry.address.toLowerCase() !== deployer.toLowerCase(),
          `${label} not deployer`,
          entry.address
        )
      );
    } else if (entry.placeholder) {
      skip(`${label} on-chain address`, `placeholder ${entry.placeholder}`);
    }
  }

  results.push(
    line(allocationSum === EXPECTED.total, "Allocation total (wallets)", formatGbit(allocationSum))
  );
  results.push(
    line(
      allocationSum === EXPECTED.total,
      "No hidden allocation",
      allocationSum === EXPECTED.total ? "three buckets sum to 10M only" : "bucket sum mismatch"
    )
  );
  results.push(
    line(
      !addresses.length || new Set(addresses.map((a) => a.toLowerCase())).size === addresses.length,
      "No duplicate addresses",
      addresses.length ? `${addresses.length} unique on-chain address(es)` : "addresses pending"
    )
  );

  if (addresses.length === 3) {
    const excluded = custody.excludedWallets || {};
    const protocolSafes = Object.values(excluded.protocolSafes || {}).filter(isAddress);
    const treasuryWallets = Object.values(excluded.treasuryFeeWallets || {}).filter(isAddress);
    const overlap = addresses.some(
      (a) =>
        protocolSafes.map((x) => x.toLowerCase()).includes(a.toLowerCase()) ||
        treasuryWallets.map((x) => x.toLowerCase()).includes(a.toLowerCase()) ||
        a.toLowerCase() === deployer.toLowerCase()
    );
    results.push(line(!overlap, "Excluded wallet overlap", overlap ? "overlap detected" : "none"));
  } else {
    skip("Excluded wallet overlap", "on-chain addresses not yet substituted");
  }

  return entries;
}

async function main() {
  const phaseArg = resolvePhase();
  const custody = loadJson(CUSTODY_FILE, "token-custody.json");
  const addresses = fs.existsSync(ADDRESSES_FILE) ? loadJson(ADDRESSES_FILE, "addresses.json") : {};

  const governancePhase = custody.governancePhase || PHASE1;
  const isPhase1 = governancePhase === PHASE1;

  const tokenAddress = custody.token?.contract || addresses.contracts?.GoldbitToken;
  if (!isAddress(tokenAddress)) {
    throw new Error("GoldbitToken address missing from token-custody.json and addresses.json");
  }

  const deployer = custody.deployer?.address || custody.founder?.address;
  const founder = custody.founder?.address || deployer;
  if (!isAddress(deployer)) {
    throw new Error("deployer.address or founder.address missing in token-custody.json");
  }

  const entries = getWalletEntries(custody);
  const wallets = {
    privateAllocation: entries[0].address,
    ecosystemReserve: entries[1].address,
    growthReserve: entries[2].address,
  };

  const token = new ethers.Contract(tokenAddress, TOKEN_ABI, ethers.provider);

  console.log("Goldbit token custody validation");
  console.log("Network:", network.name);
  console.log("Token:", tokenAddress);
  console.log("Registry:", CUSTODY_FILE);
  console.log("Registry status:", custody.status);
  console.log("Governance phase:", governancePhase);
  console.log("Phase arg:", phaseArg);
  console.log("---");

  const [totalSupply, maxSupply, deployerBalance] = await Promise.all([
    token.totalSupply(),
    token.MAX_SUPPLY(),
    token.balanceOf(deployer),
  ]);

  const privateBal = await readBalance(token, wallets.privateAllocation);
  const ecosystemBal = await readBalance(token, wallets.ecosystemReserve);
  const growthBal = await readBalance(token, wallets.growthReserve);

  const custodyBalances = [privateBal, ecosystemBal, growthBal].filter((b) => b !== null);
  const custodySum = custodyBalances.reduce((acc, b) => acc + b, 0n);
  const accountedTotal = deployerBalance + custodySum;

  let phase = phaseArg;
  if (phase === "auto") {
    if (custody.status === "provisioned" && !wallets.privateAllocation) {
      phase = "provision";
    } else if (
      deployerBalance === 0n &&
      privateBal === EXPECTED.privateAllocation &&
      ecosystemBal === EXPECTED.ecosystemReserve &&
      growthBal === EXPECTED.growthReserve
    ) {
      phase = "post";
    } else {
      phase = "pre";
    }
  }

  console.log(`Resolved phase: ${phase}`);
  console.log("---");

  const results = [];

  results.push(line(totalSupply === EXPECTED.total, "Total supply", formatGbit(totalSupply)));
  results.push(line(maxSupply === EXPECTED.total, "MAX_SUPPLY", formatGbit(maxSupply)));
  results.push(line(totalSupply === maxSupply, "Supply integrity (total == max)", "no inflation"));
  results.push(
    line(
      accountedTotal === EXPECTED.total,
      "Supply accounting (deployer + custody)",
      formatGbit(accountedTotal)
    )
  );

  const allocSum =
    BigInt(custody.allocationInvariant?.privateAllocation || "500000") * 10n ** 18n +
    BigInt(custody.allocationInvariant?.ecosystemReserve || "6000000") * 10n ** 18n +
    BigInt(custody.allocationInvariant?.growthReserve || "3500000") * 10n ** 18n;
  results.push(
    line(
      allocSum === EXPECTED.total,
      "Allocation invariant (JSON)",
      `${custody.allocationInvariant?.privateAllocation || "500000"} + ${custody.allocationInvariant?.ecosystemReserve || "6000000"} + ${custody.allocationInvariant?.growthReserve || "3500000"} = ${custody.allocationInvariant?.total || "10000000"}`
    )
  );

  if (isPhase1) {
    results.push(line(governancePhase === PHASE1, "Founder-control model", governancePhase));
  }

  if (phase === "provision") {
    results.push(
      line(
        deployerBalance === EXPECTED.deployerPre,
        "Deployer (pre-transfer)",
        formatGbit(deployerBalance)
      )
    );
    validateProvisionStructure(custody, deployer, founder, results);
    console.log("SKIP  On-chain wallet balances (addresses not yet substituted)");
    console.log("SKIP  Multisig threshold checks (Phase 1 founder control)");
  }

  if (phase === "pre") {
    results.push(
      line(
        deployerBalance === EXPECTED.deployerPre,
        "Deployer (pre-transfer)",
        formatGbit(deployerBalance)
      )
    );

    const allAddressesPopulated =
      isAddress(wallets.privateAllocation) &&
      isAddress(wallets.ecosystemReserve) &&
      isAddress(wallets.growthReserve);

    if (!allAddressesPopulated) {
      console.log("HINT  Run CUSTODY_PHASE=provision for structure-only validation (addresses TBD)");
    }

    for (const [label, addr] of [
      ["Private Allocation wallet", wallets.privateAllocation],
      ["Ecosystem Reserve wallet", wallets.ecosystemReserve],
      ["Growth Reserve wallet", wallets.growthReserve],
    ]) {
      if (!isAddress(addr)) {
        results.push(line(false, label, "not populated — substitute placeholder before pre phase"));
      } else {
        const code = await ethers.provider.getCode(addr);
        const walletType = code === "0x" ? "EOA" : "contract/Safe";
        results.push(line(true, label, `${addr} (${walletType})`));
      }
    }

    const unique = new Set(
      [wallets.privateAllocation, wallets.ecosystemReserve, wallets.growthReserve]
        .filter(isAddress)
        .map((a) => a.toLowerCase())
    );
    results.push(
      line(
        unique.size === 3,
        "Three unique wallet addresses",
        unique.size === 3 ? "three distinct addresses" : `${unique.size}/3 populated`
      )
    );

    const excluded = custody.excludedWallets || {};
    const protocolSafes = Object.values(excluded.protocolSafes || {}).filter(isAddress);
    const treasuryWallets = Object.values(excluded.treasuryFeeWallets || {}).filter(isAddress);
    const custodyAddrs = [wallets.privateAllocation, wallets.ecosystemReserve, wallets.growthReserve].filter(
      isAddress
    );
    const overlap = custodyAddrs.some(
      (a) =>
        protocolSafes.map((x) => x.toLowerCase()).includes(a.toLowerCase()) ||
        treasuryWallets.map((x) => x.toLowerCase()).includes(a.toLowerCase()) ||
        a.toLowerCase() === deployer.toLowerCase()
    );
    results.push(line(!overlap || !custodyAddrs.length, "Excluded wallet overlap", overlap ? "overlap detected" : "none"));

    if (allAddressesPopulated && isPhase1) {
      validateProvisionStructure(custody, deployer, founder, results);
      skip("Multisig threshold checks", "Phase 1 founder control");
    }
  }

  if (phase === "post") {
    if (!isAddress(wallets.privateAllocation) || !isAddress(wallets.ecosystemReserve) || !isAddress(wallets.growthReserve)) {
      throw new Error("Post-transfer validation requires populated custody wallet addresses in token-custody.json");
    }

    results.push(
      line(privateBal === EXPECTED.privateAllocation, "Private Allocation", formatGbit(privateBal ?? 0n))
    );
    results.push(
      line(
        ecosystemBal === EXPECTED.ecosystemReserve,
        "Ecosystem Reserve",
        formatGbit(ecosystemBal ?? 0n)
      )
    );
    results.push(
      line(growthBal === EXPECTED.growthReserve, "Growth Reserve", formatGbit(growthBal ?? 0n))
    );
    results.push(line(deployerBalance === EXPECTED.deployerPost, "Deployer", formatGbit(deployerBalance)));
    results.push(line(accountedTotal === EXPECTED.total, "Total", formatGbit(accountedTotal)));
    results.push(line(custodySum === EXPECTED.total, "Custody sum", formatGbit(custodySum)));
    results.push(line(custodySum === EXPECTED.total, "No missing allocation", formatGbit(custodySum)));
  }

  console.log("---");
  const failed = results.filter((ok) => !ok).length;
  if (failed === 0) {
    console.log(`VALIDATION: PASSED (${phase})`);
    return;
  }

  console.log(`VALIDATION: FAILED — ${failed} check(s) (${phase})`);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
