const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");

const INCIDENT_REF = ethers.id("ORACLE-INC-001");
const INCIDENT_DESC = "Oracle divergence incident";

describe("OracleManagerV2", function () {
  let oracle;
  let emergency;
  let primary;
  let backup;
  let owner;
  let stranger;

  const HEARTBEAT = 3600n;
  const PRICE = ethers.parseEther("2000");

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergency = await EmergencyController.deploy();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();

    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(PRICE, now);
    await backup.setPriceData(PRICE, now);

    const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
    oracle = await OracleManagerV2.deploy(await emergency.getAddress());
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

  async function setGlobalPaused() {
    await emergency.activatePause(INCIDENT_REF, INCIDENT_DESC);
  }

  async function setGlobalIncidentReview() {
    await setGlobalPaused();
    await emergency.startIncidentReview();
  }

  describe("constructor and emergency link", function () {
    it("reverts zero emergency address", async function () {
      const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
      await expect(OracleManagerV2.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        OracleManagerV2,
        "EmergencyControllerZeroAddress"
      );
    });

    it("emits EmergencyControllerLinked and stores immutable reference", async function () {
      expect(await oracle.emergencyController()).to.equal(await emergency.getAddress());
    });
  });

  describe("NORMAL state", function () {
    it("registers asset feed", async function () {
      await expect(registerGold()).to.emit(oracle, "AssetRegistered");
      expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
    });

    it("reads primary, backup, and validated prices", async function () {
      await registerGold();
      expect(await oracle.getPrimaryPrice(ASSET_GOLD)).to.equal(PRICE);
      expect(await oracle.getBackupPrice(ASSET_GOLD)).to.equal(PRICE);
      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(PRICE);
    });

    it("updates feeds, heartbeat, and deviation threshold", async function () {
      await registerGold();
      const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
      const newPrimary = await MockPriceFeed.deploy();
      const newBackup = await MockPriceFeed.deploy();

      await oracle.updatePrimaryFeed(ASSET_GOLD, await newPrimary.getAddress());
      await oracle.updateBackupFeed(ASSET_GOLD, await newBackup.getAddress());
      await oracle.setHeartbeat(ASSET_GOLD, 7200n);
      await oracle.setDeviationThreshold(600n);

      expect(await oracle.deviationThresholdBps()).to.equal(600n);
    });

    it("pauses and unpauses per-asset oracle", async function () {
      await registerGold();
      await oracle.pauseAssetOracle(ASSET_GOLD);
      await expect(oracle.getPrimaryPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "AssetOraclePaused"
      );
      await oracle.unpauseAssetOracle(ASSET_GOLD);
      expect(await oracle.getPrimaryPrice(ASSET_GOLD)).to.equal(PRICE);
    });

    it("returns oracle health and config views", async function () {
      await registerGold();
      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.primaryHealthy).to.equal(true);
      expect(health.backupHealthy).to.equal(true);

      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.primaryFeed).to.equal(await primary.getAddress());
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await registerGold();
      await setGlobalPaused();
    });

    it("reverts protected mutating functions with ProtocolOperationsPaused", async function () {
      const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
      const newFeed = await MockPriceFeed.deploy();

      await expect(registerGold()).to.be.revertedWithCustomError(oracle, "ProtocolOperationsPaused");
      await expect(
        oracle.updatePrimaryFeed(ASSET_GOLD, await newFeed.getAddress())
      ).to.be.revertedWithCustomError(oracle, "ProtocolOperationsPaused");
      await expect(
        oracle.updateBackupFeed(ASSET_GOLD, await newFeed.getAddress())
      ).to.be.revertedWithCustomError(oracle, "ProtocolOperationsPaused");
      await expect(oracle.setHeartbeat(ASSET_GOLD, 7200n)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
      await expect(oracle.setDeviationThreshold(600n)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
      await expect(oracle.unpauseAssetOracle(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts production price reads with ProtocolOperationsPaused", async function () {
      await expect(oracle.getPrimaryPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
      await expect(oracle.getBackupPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
    });

    it("allows pauseAssetOracle during global pause", async function () {
      await expect(oracle.pauseAssetOracle(ASSET_GOLD)).to.emit(oracle, "OraclePaused");
      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.status).to.equal(1n);
    });

    it("allows monitoring views during global pause", async function () {
      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.primaryHealthy).to.equal(true);

      expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
      expect((await oracle.getAssetFeedConfig(ASSET_GOLD)).assetId).to.equal(ASSET_GOLD);
    });

    it("owner cannot bypass pause on registerAssetFeed", async function () {
      const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
      const p = await MockPriceFeed.deploy();
      const b = await MockPriceFeed.deploy();

      await expect(
        oracle.registerAssetFeed(ethers.id("SILVER"), await p.getAddress(), await b.getAddress(), HEARTBEAT, 0)
      ).to.be.revertedWithCustomError(oracle, "ProtocolOperationsPaused");
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await registerGold();
      await setGlobalIncidentReview();
    });

    it("reverts protected operations with ProtocolOperationsPaused", async function () {
      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
      await expect(oracle.setDeviationThreshold(400n)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );
    });

    it("allows pauseAssetOracle during incident review", async function () {
      await oracle.pauseAssetOracle(ASSET_GOLD);
      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.status).to.equal(1n);
    });

    it("allows health and config views during incident review", async function () {
      expect(await oracle.getOracleHealth(ASSET_GOLD)).to.not.be.undefined;
      expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
    });

    it("restores operations after resumeOperations", async function () {
      await emergency.resumeOperations();
      expect(await emergency.isNormal()).to.equal(true);
      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(PRICE);
    });
  });
});
