const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");

const HEARTBEAT = 3600n;
const PYTH_PRICE_ID = ethers.id("PYTH-INT-GOLD");
const PYTH_EXPO = -8;
const MAX_CONF_BPS = 500n;

const INCIDENT_REF = ethers.id("PYTH-INTEGRATION-PAUSE");
const INCIDENT_DESC = "Pyth integration pause test";

describe("PythCacheAdapter integration", function () {
  async function latestTimestamp(offsetSeconds = 0n) {
    const block = await ethers.provider.getBlock("latest");
    return BigInt(block.timestamp) + offsetSeconds;
  }

  async function deployStack() {
    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    const emergency = await EmergencyController.deploy();

    const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
    const oracle = await OracleManagerV2.deploy(await emergency.getAddress());

    return { emergency, oracle };
  }

  async function deployChainlinkPrimary(price8, updatedAtOffset = 0n) {
    const MockChainlinkAggregator = await ethers.getContractFactory("MockChainlinkAggregator");
    const agg = await MockChainlinkAggregator.deploy();
    await agg.setDecimals(8);

    const updatedAt = await latestTimestamp(updatedAtOffset);
    await agg.setRoundData(1n, price8, updatedAt, updatedAt, 1n);

    const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
    const adapter = await ChainlinkAdapter.deploy(await agg.getAddress());
    return { agg, adapter };
  }

  async function deployPythBackup(price, publishTimeOffset = 0n) {
    const MockPyth = await ethers.getContractFactory("MockPyth");
    const pyth = await MockPyth.deploy();
    const publishTime = await latestTimestamp(publishTimeOffset);
    await pyth.setPrice(PYTH_PRICE_ID, price, 1_000_000n, PYTH_EXPO, publishTime);

    const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
    const adapter = await PythCacheAdapter.deploy(
      await pyth.getAddress(),
      PYTH_PRICE_ID,
      PYTH_EXPO,
      MAX_CONF_BPS
    );
    await adapter.refresh([], { value: 0 });
    return { pyth, adapter };
  }

  function scale8To18(price8) {
    return price8 * 10n ** 10n;
  }

  describe("PCA-INT-01 registration and primary price", function () {
    it("registers Chainlink primary and Pyth backup; returns primary validated price", async function () {
      const { oracle } = await deployStack();
      const price8 = 2_000_000_000_000n;
      const { adapter: primary } = await deployChainlinkPrimary(price8);
      const { adapter: backup } = await deployPythBackup(price8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(scale8To18(price8));
    });
  });

  describe("PCA-INT-02 stale Pyth backup", function () {
    it("marks backup unhealthy when publishTime exceeds heartbeat", async function () {
      const { oracle } = await deployStack();
      const price8 = 1_000_000_000n;
      const { agg, adapter: primary } = await deployChainlinkPrimary(price8);
      const { adapter: backup } = await deployPythBackup(price8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      await ethers.provider.send("evm_increaseTime", [Number(HEARTBEAT + 120n)]);
      await ethers.provider.send("evm_mine", []);

      const freshUpdatedAt = await latestTimestamp();
      await agg.setRoundData(1n, price8, freshUpdatedAt, freshUpdatedAt, 1n);

      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.primaryHealthy).to.equal(true);
      expect(health.backupHealthy).to.equal(false);
    });
  });

  describe("PCA-INT-03 failover to Pyth", function () {
    it("returns Pyth backup price when Chainlink primary is stale", async function () {
      const { oracle } = await deployStack();
      const primaryPrice8 = 1_000_000_000n;
      const backupPrice8 = 3_500_000_000n;

      const { adapter: primary } = await deployChainlinkPrimary(primaryPrice8, -(HEARTBEAT + 60n));
      const { adapter: backup } = await deployPythBackup(backupPrice8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(scale8To18(backupPrice8));
    });
  });

  describe("PCA-INT-04 deviation warning", function () {
    it("returns primary when both healthy but prices diverge; emits OracleWarning", async function () {
      const { oracle } = await deployStack();
      const primaryPrice8 = 2_000_000_000_000n;
      const backupPrice8 = 1_000_000_000n;

      const { adapter: primary } = await deployChainlinkPrimary(primaryPrice8);
      const { adapter: backup } = await deployPythBackup(backupPrice8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.emit(oracle, "OracleWarning");

      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(scale8To18(primaryPrice8));

      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.deviationDetected).to.equal(true);
    });
  });

  describe("PCA-INT-05 global pause", function () {
    it("blocks getValidatedPrice during pause; health views remain available", async function () {
      const { oracle, emergency } = await deployStack();
      const price8 = 1_500_000_000n;
      const { adapter: primary } = await deployChainlinkPrimary(price8);
      const { adapter: backup } = await deployPythBackup(price8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      await emergency.activatePause(INCIDENT_REF, INCIDENT_DESC);

      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
        oracle,
        "ProtocolOperationsPaused"
      );

      expect(await oracle.getOracleHealth(ASSET_GOLD)).to.not.be.undefined;
    });
  });

  describe("PCA-INT-06 all oracles unavailable", function () {
    it("reverts ALL_ORACLES_UNAVAILABLE when primary and backup are stale", async function () {
      const { oracle } = await deployStack();
      const price8 = 900_000_000n;

      const { adapter: primary } = await deployChainlinkPrimary(price8);
      const { adapter: backup } = await deployPythBackup(price8);

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      await ethers.provider.send("evm_increaseTime", [Number(HEARTBEAT + 300n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWith("ALL_ORACLES_UNAVAILABLE");
    });
  });
});
