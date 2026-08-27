const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("../../helpers/constants");

const HEARTBEAT = 3600n;

/**
 * Deploys OracleManager with MockPriceFeed adapters and a wired RulesEngine.
 */
async function deployOracleRulesStack(initialPrice, highWaterMark) {
  const [owner] = await ethers.getSigners();

  const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
  const primary = await MockPriceFeed.deploy();
  const backup = await MockPriceFeed.deploy();

  const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
  await primary.setPriceData(initialPrice, now);
  await backup.setPriceData(initialPrice, now);

  const OracleManager = await ethers.getContractFactory("OracleManager");
  const oracle = await OracleManager.deploy();

  await oracle.registerAssetFeed(
    ASSET_GOLD,
    await primary.getAddress(),
    await backup.getAddress(),
    HEARTBEAT,
    0
  );

  const RulesEngine = await ethers.getContractFactory("RulesEngine");
  const rules = await RulesEngine.deploy(await oracle.getAddress());
  await rules.registerAsset(ASSET_GOLD, highWaterMark);

  return { owner, oracle, rules, primary, backup };
}

async function setFeedPrices(primary, backup, price) {
  const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
  await primary.setPriceData(price, now);
  await backup.setPriceData(price, now);
}

async function deployAllocationEngine() {
  const AllocationEngine = await ethers.getContractFactory("AllocationEngine");
  return AllocationEngine.deploy();
}

async function deployTreasury(wallets) {
  const TreasuryManager = await ethers.getContractFactory("TreasuryManager");
  return TreasuryManager.deploy(
    wallets.ops.address,
    wallets.dev.address,
    wallets.emergency.address,
    wallets.insurance.address,
    wallets.growth.address
  );
}

module.exports = {
  ASSET_GOLD,
  HEARTBEAT,
  deployOracleRulesStack,
  setFeedPrices,
  deployAllocationEngine,
  deployTreasury,
};
