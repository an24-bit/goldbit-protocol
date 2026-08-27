const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");

describe("OracleManager", function () {
  let oracle;
  let primary;
  let backup;
  let owner;
  let stranger;

  const HEARTBEAT = 3600n;
  const PRICE = ethers.parseEther("2000");

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();

    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(PRICE, now);
    await backup.setPriceData(PRICE, now);

    const OracleManager = await ethers.getContractFactory("OracleManager");
    oracle = await OracleManager.deploy();
  });

  async function registerGold(active = 0) {
    return oracle.registerAssetFeed(
      ASSET_GOLD,
      await primary.getAddress(),
      await backup.getAddress(),
      HEARTBEAT,
      active
    );
  }

  describe("feed registration", function () {
    it("registers asset feed", async function () {
      await expect(registerGold()).to.emit(oracle, "AssetRegistered");

      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.assetId).to.equal(ASSET_GOLD);
      expect(config.primaryFeed).to.equal(await primary.getAddress());
      expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
    });

    it("reverts duplicate registration", async function () {
      await registerGold();
      await expect(registerGold()).to.be.revertedWithCustomError(
        oracle,
        "AssetAlreadyRegistered"
      );
    });

    it("reverts when non-owner registers", async function () {
      await expect(
        oracle
          .connect(stranger)
          .registerAssetFeed(ASSET_GOLD, await primary.getAddress(), await backup.getAddress(), HEARTBEAT, 0)
      ).to.be.revertedWithCustomError(oracle, "OwnableUnauthorizedAccount");
    });
  });

  describe("stale feed rejection", function () {
    it("reverts getPrimaryPrice with STALE_ORACLE_DATA", async function () {
      await registerGold();
      await primary.setPriceData(PRICE, 1n);

      await expect(oracle.getPrimaryPrice(ASSET_GOLD)).to.be.revertedWith(
        "STALE_ORACLE_DATA"
      );
    });

    it("reverts getValidatedPrice when all feeds stale", async function () {
      await registerGold();
      await primary.setPriceData(PRICE, 1n);
      await backup.setPriceData(PRICE, 1n);

      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWith(
        "ALL_ORACLES_UNAVAILABLE"
      );
    });
  });

  describe("oracle pause", function () {
    it("pauses asset oracle and blocks price reads", async function () {
      await registerGold();
      await oracle.pauseAssetOracle(ASSET_GOLD);

      await expect(oracle.getPrimaryPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "AssetOraclePaused"
      );
    });

    it("unpauses asset oracle", async function () {
      await registerGold();
      await oracle.pauseAssetOracle(ASSET_GOLD);
      await oracle.unpauseAssetOracle(ASSET_GOLD);

      expect(await oracle.getPrimaryPrice(ASSET_GOLD)).to.equal(PRICE);
    });
  });

  describe("deviation detection", function () {
    it("emits OracleWarning when primary and backup diverge beyond threshold", async function () {
      await registerGold();
      const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
      await primary.setPriceData(ethers.parseEther("1000"), now);
      await backup.setPriceData(ethers.parseEther("1100"), now);

      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.emit(oracle, "OracleWarning");
      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(
        ethers.parseEther("1000")
      );
    });

    it("reports deviation in getOracleHealth", async function () {
      await registerGold();
      const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
      await primary.setPriceData(ethers.parseEther("1000"), now);
      await backup.setPriceData(ethers.parseEther("1100"), now);

      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.primaryHealthy).to.equal(true);
      expect(health.backupHealthy).to.equal(true);
      expect(health.deviationDetected).to.equal(true);
    });
  });
});
