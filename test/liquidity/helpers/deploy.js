const { ethers } = require("hardhat");

/**
 * Deploys ClientShareLedgerV1 + RedemptionManagerV1 for liquidity integration tests.
 */
async function deployLiquidityStack() {
  const [owner, custodian, navPublisher, settlementOperator, client] = await ethers.getSigners();

  const EmergencyController = await ethers.getContractFactory("EmergencyController");
  const emergencyController = await EmergencyController.deploy();

  const MockStablecoin = await ethers.getContractFactory("MockStablecoin");
  const usdc = await MockStablecoin.deploy("Mock USDC", "mUSDC");

  const ClientShareLedgerV1 = await ethers.getContractFactory("ClientShareLedgerV1");
  const ledger = await ClientShareLedgerV1.deploy(custodian.address, navPublisher.address);

  const RedemptionManagerV1 = await ethers.getContractFactory("RedemptionManagerV1");
  const redemption = await RedemptionManagerV1.deploy(
    await ledger.getAddress(),
    await usdc.getAddress(),
    await emergencyController.getAddress(),
    settlementOperator.address
  );

  await ledger.setRedemptionManager(await redemption.getAddress());

  return {
    owner,
    custodian,
    navPublisher,
    settlementOperator,
    client,
    emergencyController,
    usdc,
    ledger,
    redemption,
  };
}

module.exports = { deployLiquidityStack };
