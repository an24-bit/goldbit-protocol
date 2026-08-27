const { ethers } = require("hardhat");

/**
 * Deploys FeeCollector + ClientPoolLedgerStub + treasury stack for blueprint tests.
 */
async function deployBlueprintStack() {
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

  return {
    owner,
    client,
    ops,
    dev,
    emergencyWallet,
    insurance,
    growth,
    emergencyController,
    treasury,
    feeCollector,
    stablecoin,
    stub,
  };
}

async function deployVestingStack() {
  const [owner, beneficiary] = await ethers.getSigners();

  const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
  const token = await GoldbitToken.deploy();

  const VestingFactory = await ethers.getContractFactory("VestingFactory");
  const factory = await VestingFactory.deploy(await token.getAddress());

  return { owner, beneficiary, token, factory };
}

module.exports = { deployBlueprintStack, deployVestingStack };
