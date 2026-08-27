/**
 * Validates deployed Sepolia blueprint infrastructure (read-only + optional demo).
 *
 * Usage:
 *   npm run validate:blueprint-sepolia
 *   BLUEPRINT_LIVE_DEMO=1 npm run validate:blueprint-sepolia   # small on-chain deposit probe
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers, network } = require("hardhat");
const { getDeploymentsDir, REPO_ROOT } = require("../lib/v2-paths");

const EXPECTED_CHAIN_ID = 11155111;
const BLUEPRINT_MANIFEST = path.join(getDeploymentsDir("sepolia-v2"), "blueprint-addresses.json");
const CORE_MANIFEST = path.join(getDeploymentsDir("sepolia-v2"), "addresses.json");

const FEE_COLLECTOR_ABI = [
  "function FEE_BPS() view returns (uint256)",
  "function treasuryManager() view returns (address)",
  "function authorizedCallers(address) view returns (bool)",
  "function calculateFee(uint256 grossAmount) view returns (uint256 feeAmount, uint256 netAmount)",
];

const STUB_ABI = [
  "function settlementToken() view returns (address)",
  "function feeCollector() view returns (address)",
  "function emergencyController() view returns (address)",
  "function deposit(uint256 grossAmount)",
  "function unitBalance(address) view returns (uint256)",
];

const TREASURY_ABI = ["function distributeFees(address token)"];

const ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
  "function mint(address,uint256)",
];

const VESTING_FACTORY_ABI = [
  "function grantToken() view returns (address)",
  "function MAX_GROWTH_GRANT_WEI() view returns (uint256)",
  "function totalGranted() view returns (uint256)",
];

function line(ok, label, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${detail}`);
  return ok;
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function main() {
  console.log("=== Goldbit Blueprint Sepolia Validation ===\n");
  console.log("Network:", network.name);

  if (network.name !== "sepolia") {
    throw new Error(`Must run on sepolia (got "${network.name}")`);
  }

  if (!fs.existsSync(BLUEPRINT_MANIFEST)) {
    throw new Error(`Blueprint manifest missing. Run: npm run deploy:blueprint-sepolia`);
  }

  const blueprint = loadJson(BLUEPRINT_MANIFEST);
  const core = loadJson(CORE_MANIFEST);
  let ok = true;

  ok = line(Number(blueprint.chainId) === EXPECTED_CHAIN_ID, "Chain ID", String(blueprint.chainId)) && ok;
  ok =
    line(
      blueprint.status === "blueprint-prototype",
      "Status",
      blueprint.status || "missing"
    ) && ok;

  const linked = blueprint.linkedCore || {};
  ok =
    line(
      linked.TreasuryManagerV2 === core.contracts.TreasuryManagerV2,
      "Treasury link matches core manifest",
      linked.TreasuryManagerV2
    ) && ok;

  const contracts = blueprint.contracts || {};
  const modules = ["FeeCollector", "SepoliaDemoStablecoin", "ClientPoolLedgerStub", "VestingFactory"];

  for (const name of modules) {
    const address = contracts[name];
    if (!address) {
      ok = line(false, `${name} address`, "missing from manifest") && ok;
      continue;
    }
    const code = await ethers.provider.getCode(address);
    ok = line(code !== "0x", `${name} bytecode`, address) && ok;
  }

  const feeCollector = new ethers.Contract(contracts.FeeCollector, FEE_COLLECTOR_ABI, ethers.provider);
  const stub = new ethers.Contract(contracts.ClientPoolLedgerStub, STUB_ABI, ethers.provider);
  const factory = new ethers.Contract(contracts.VestingFactory, VESTING_FACTORY_ABI, ethers.provider);

  const feeBps = await feeCollector.FEE_BPS();
  ok = line(feeBps === 50n, "Corporate fee BPS", "50") && ok;

  ok =
    line(
      (await feeCollector.treasuryManager()) === linked.TreasuryManagerV2,
      "FeeCollector treasury pointer",
      await feeCollector.treasuryManager()
    ) && ok;

  ok =
    line(
      await feeCollector.authorizedCallers(contracts.ClientPoolLedgerStub),
      "Stub authorized on FeeCollector",
      "true"
    ) && ok;

  ok =
    line(
      (await stub.feeCollector()) === contracts.FeeCollector,
      "Stub feeCollector link",
      await stub.feeCollector()
    ) && ok;

  ok =
    line(
      (await stub.emergencyController()) === linked.EmergencyController,
      "Stub emergencyController link",
      await stub.emergencyController()
    ) && ok;

  ok =
    line(
      (await factory.grantToken()) === linked.GoldbitToken,
      "VestingFactory GBIT token",
      await factory.grantToken()
    ) && ok;

  ok =
    line(
      (await factory.totalGranted()) === 0n,
      "No grants deployed yet",
      "0 GBIT granted"
    ) && ok;

  if (process.env.BLUEPRINT_LIVE_DEMO === "1") {
    console.log("\n--- Live demo probe (minimal deposit) ---");
    const [signer] = await ethers.getSigners();
    const stable = new ethers.Contract(contracts.SepoliaDemoStablecoin, ERC20_ABI, signer);
    const stubWrite = new ethers.Contract(contracts.ClientPoolLedgerStub, STUB_ABI, signer);
    const treasury = new ethers.Contract(
      linked.TreasuryManagerV2,
      TREASURY_ABI,
      signer
    );

    const gross = ethers.parseEther("1000");
    const mintTx = await stable.mint(signer.address, gross);
    await mintTx.wait();
    const approveTx = await stable.approve(contracts.FeeCollector, gross);
    await approveTx.wait();

    const depositTx = await stubWrite.deposit(gross);
    await depositTx.wait();

    const [fee] = await feeCollector.calculateFee(gross);
    const treasuryBal = await stable.balanceOf(linked.TreasuryManagerV2);
    ok = line(treasuryBal === fee, "Live deposit fee in treasury", ethers.formatEther(fee)) && ok;

    const distributeTx = await treasury.distributeFees(contracts.SepoliaDemoStablecoin);
    await distributeTx.wait();
    ok = line(true, "Live distributeFees", "executed") && ok;
  } else {
    console.log("\nINFO  Set BLUEPRINT_LIVE_DEMO=1 to run a minimal on-chain deposit probe.");
  }

  console.log("\n=== Summary ===");
  if (ok) {
    console.log("RESULT: PASS — Blueprint Sepolia infrastructure validated");
    process.exitCode = 0;
  } else {
    console.log("RESULT: FAIL");
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
