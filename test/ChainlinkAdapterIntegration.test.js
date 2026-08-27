const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");

const HEARTBEAT = 3600n;
const INCIDENT_REF = ethers.id("CL-INTEGRATION-PAUSE");
const INCIDENT_DESC = "Chainlink integration pause test";

describe("ChainlinkAdapter integration", function () {
  async function deployStack() {
    const [owner] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    const emergency = await EmergencyController.deploy();

    const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
    const oracle = await OracleManagerV2.deploy(await emergency.getAddress());

    return { owner, emergency, oracle };
  }

  async function deployChainlinkAdapter(aggregator, round) {
    const MockChainlinkAggregator = await ethers.getContractFactory("MockChainlinkAggregator");
    const agg = await MockChainlinkAggregator.deploy();
    await agg.setDecimals(8);
    await agg.setRoundData(
      round.roundId,
      round.answer,
      round.startedAt,
      round.updatedAt,
      round.answeredInRound
    );

    const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
    const adapter = await ChainlinkAdapter.deploy(await agg.getAddress());
    return { agg, adapter };
  }

  async function freshRound(answer, updatedAtOffsetSeconds = 0n) {
    const block = await ethers.provider.getBlock("latest");
    const updatedAt = BigInt(block.timestamp) + updatedAtOffsetSeconds;
    return {
      roundId: 42n,
      answer,
      startedAt: updatedAt,
      updatedAt,
      answeredInRound: 42n,
    };
  }

  describe("adapter registration and OracleManagerV2", function () {
    it("registers ChainlinkAdapter and reads validated price", async function () {
      const { oracle } = await deployStack();
      const price8 = 2_000_000_000_000n;
      const { adapter: primary } = await deployChainlinkAdapter(
        null,
        await freshRound(price8)
      );
      const { adapter: backup } = await deployChainlinkAdapter(
        null,
        await freshRound(price8)
      );

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      const expected = price8 * 10n ** 10n;
      expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(expected);
    });
  });

  describe("heartbeat expiry", function () {
    it("marks primary unhealthy when Chainlink updatedAt exceeds heartbeat", async function () {
      const { oracle } = await deployStack();
      const price8 = 1_000_000_000n;
      const staleUpdatedAt = -(HEARTBEAT + 100n);
      const { adapter: primary } = await deployChainlinkAdapter(
        null,
        await freshRound(price8, staleUpdatedAt)
      );
      const { adapter: backup } = await deployChainlinkAdapter(
        null,
        await freshRound(price8)
      );

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      const health = await oracle.getOracleHealth(ASSET_GOLD);
      expect(health.primaryHealthy).to.equal(false);
      expect(health.backupHealthy).to.equal(true);

      await expect(oracle.getPrimaryPrice(ASSET_GOLD)).to.be.revertedWith(
        "STALE_ORACLE_DATA"
      );
    });
  });

  describe("failover", function () {
    it("uses backup ChainlinkAdapter when primary is stale", async function () {
      const { oracle } = await deployStack();
      const primaryPrice8 = 1_000_000_000n;
      const backupPrice8 = 2_500_000_000n;

      const { adapter: primary } = await deployChainlinkAdapter(
        null,
        await freshRound(primaryPrice8, -(HEARTBEAT + 60n))
      );
      const { adapter: backup } = await deployChainlinkAdapter(
        null,
        await freshRound(backupPrice8)
      );

      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      const validated = await oracle.getValidatedPrice.staticCall(ASSET_GOLD);
      expect(validated).to.equal(backupPrice8 * 10n ** 10n);
    });
  });

  describe("pause behavior", function () {
    it("blocks getValidatedPrice during global pause; health views remain available", async function () {
      const { oracle, emergency } = await deployStack();
      const price8 = 3_000_000_000n;
      const { adapter: primary } = await deployChainlinkAdapter(
        null,
        await freshRound(price8)
      );
      const { adapter: backup } = await deployChainlinkAdapter(
        null,
        await freshRound(price8)
      );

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
      expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
    });
  });
});
