const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");

describe("RulesEngine", function () {
  let rules;
  let oracle;
  let primary;
  let backup;
  let owner;

  const HWM = ethers.parseEther("10000");
  const HEARTBEAT = 3600n;

  beforeEach(async function () {
    [owner] = await ethers.getSigners();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();

    const OracleManager = await ethers.getContractFactory("OracleManager");
    oracle = await OracleManager.deploy();

    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(HWM, now);
    await backup.setPriceData(HWM, now);

    await oracle.registerAssetFeed(
      ASSET_GOLD,
      await primary.getAddress(),
      await backup.getAddress(),
      HEARTBEAT,
      0
    );

    const RulesEngine = await ethers.getContractFactory("RulesEngine");
    rules = await RulesEngine.deploy(await oracle.getAddress());

    await rules.registerAsset(ASSET_GOLD, HWM);
  });

  async function setOraclePrice(price) {
    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(price, now);
    await backup.setPriceData(price, now);
  }

  describe("drawdown detection", function () {
    it("returns false when price above drawdown floor", async function () {
      await setOraclePrice(ethers.parseEther("9500"));
      expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(false);
    });

    it("returns true when price breaches 7% drawdown", async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(true);
    });
  });

  describe("safety exit", function () {
    it("triggers safety exit on confirmed drawdown", async function () {
      await setOraclePrice(ethers.parseEther("9200"));

      await expect(rules.triggerSafetyExit(ASSET_GOLD))
        .to.emit(rules, "SafetyExitTriggered")
        .to.emit(rules, "DrawdownDetected");

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.currentState).to.equal(1n);
      expect(sleeve.drawdownTriggeredAt).to.be.gt(0n);
    });

    it("reverts safety exit without drawdown", async function () {
      await setOraclePrice(HWM);
      await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "DrawdownNotConfirmed"
      );
    });
  });

  describe("recovery monitoring", function () {
    beforeEach(async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      await rules.triggerSafetyExit(ASSET_GOLD);
    });

    it("starts recovery monitoring from safety exit", async function () {
      await expect(rules.startRecoveryMonitoring(ASSET_GOLD)).to.emit(
        rules,
        "RecoveryMonitoringStarted"
      );

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.currentState).to.equal(2n);
      expect(sleeve.recoveryMonitoringStartedAt).to.be.gt(0n);
    });

    it("reverts recovery monitoring from active state", async function () {
      const RulesEngine = await ethers.getContractFactory("RulesEngine");
      const fresh = await RulesEngine.deploy(await oracle.getAddress());
      await fresh.registerAsset(ASSET_GOLD, HWM);

      await expect(fresh.startRecoveryMonitoring(ASSET_GOLD)).to.be.revertedWithCustomError(
        fresh,
        "InvalidStateForOperation"
      );
    });
  });

  describe("recovery trigger", function () {
    it("checkRecoveryConditions returns false with default placeholders", async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      await rules.triggerSafetyExit(ASSET_GOLD);
      await rules.startRecoveryMonitoring(ASSET_GOLD);

      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
    });

    it("reverts triggerRecovery when conditions not met", async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      await rules.triggerSafetyExit(ASSET_GOLD);
      await rules.startRecoveryMonitoring(ASSET_GOLD);

      await expect(rules.triggerRecovery(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "RecoveryConditionsNotMet"
      );
    });
  });

  describe("high water mark", function () {
    it("updates high water mark on new peak", async function () {
      const newPeak = ethers.parseEther("11000");
      await setOraclePrice(newPeak);

      await expect(rules.updateHighWaterMark(ASSET_GOLD)).to.emit(
        rules,
        "HighWaterMarkUpdated"
      );

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.highWaterMark).to.equal(newPeak);
    });
  });
});
