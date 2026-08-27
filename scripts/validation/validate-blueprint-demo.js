/**
 * Validates Blueprint §5.5 success criteria on local Hardhat network.
 * Usage: npm run validate:blueprint-demo
 */

const { ethers } = require("hardhat");

const TEN_K = ethers.parseEther("10000");
const DEPOSIT_FEE = (TEN_K * 50n) / 10000n;
const NET = TEN_K - DEPOSIT_FEE;
const WITHDRAW_FEE = (NET * 50n) / 10000n;

function line(ok, label, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${detail}`);
  return ok;
}

async function main() {
  console.log("=== Goldbit 10/10 Blueprint Demo Validation ===\n");

  const [owner, client, ops, dev, emergencyWallet, insurance, growth] = await ethers.getSigners();

  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergencyController = await EmergencyController.deploy();

  const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
  const treasury = await TreasuryManagerV2.deploy(
    ops.address,
    dev.address,
    emergencyWallet.address,
    insurance.address,
    growth.address,
    await emergencyController.getAddress()
  );

  const FeeCollector = await ethers.getContractFactory("FeeCollector");
  const feeCollector = await FeeCollector.deploy(
    await emergencyController.getAddress(),
    await treasury.getAddress()
  );

  const MockStablecoin = await ethers.getContractFactory("MockStablecoin");
  const stablecoin = await MockStablecoin.deploy("Goldbit Test USD", "tUSD");

  const ClientPoolLedgerStub = await ethers.getContractFactory("ClientPoolLedgerStub");
  const stub = await ClientPoolLedgerStub.deploy(
    await stablecoin.getAddress(),
    await feeCollector.getAddress(),
    await emergencyController.getAddress()
  );

  await feeCollector.setAuthorizedCaller(await stub.getAddress(), true);

  let ok = true;

  await stablecoin.mint(client.address, TEN_K * 2n);
  await stablecoin.connect(client).approve(await feeCollector.getAddress(), TEN_K * 2n);

  await stub.connect(client).deposit(TEN_K);
  ok = line(await stub.unitBalance(client.address) === NET, "Scenario A net units", ethers.formatEther(NET)) && ok;
  ok =
    line(
      (await stablecoin.balanceOf(await treasury.getAddress())) === DEPOSIT_FEE,
      "Scenario A deposit fee",
      "50 tUSD"
    ) && ok;

  await treasury["distributeFees(address)"](await stablecoin.getAddress());
  const splitTotal =
    (await stablecoin.balanceOf(ops.address)) +
    (await stablecoin.balanceOf(dev.address)) +
    (await stablecoin.balanceOf(emergencyWallet.address)) +
    (await stablecoin.balanceOf(insurance.address)) +
    (await stablecoin.balanceOf(growth.address));
  ok = line(splitTotal === DEPOSIT_FEE, "5-wallet split", ethers.formatEther(DEPOSIT_FEE)) && ok;

  await stub.connect(client).withdraw(NET);
  ok =
    line(
      (await stablecoin.balanceOf(await treasury.getAddress())) === WITHDRAW_FEE,
      "Scenario B withdrawal fee",
      "49.75 tUSD"
    ) && ok;

  const totalFees = DEPOSIT_FEE + WITHDRAW_FEE;
  ok = line(totalFees === ethers.parseEther("99.75"), "Combined platform fees", "99.75 tUSD") && ok;

  console.log("\n=== Summary ===");
  if (ok) {
    console.log("RESULT: PASS — Blueprint demo criteria met (local network)");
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
