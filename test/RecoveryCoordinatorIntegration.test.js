const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");
const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");

const HWM = ethers.parseEther("10000");
const HEARTBEAT = 3600n;
const ABOVE_HURDLE = ethers.parseEther("10001");

describe("RecoveryCoordinator integration", function () {
  let emergency;
  let oracle;
  let primary;
  let backup;
  let rules;
  let coordinator;
  let owner;

  async function latestTimestamp() {
    const block = await ethers.provider.getBlock("latest");
    return BigInt(block.timestamp);
  }

  async function setOraclePrices(price, updatedAt = null) {
    const ts = updatedAt ?? (await latestTimestamp());
    await primary.setPriceData(price, ts);
    await backup.setPriceData(price, ts);
  }

  async function enterRecoveryMonitor() {
    await setOraclePrices(ethers.parseEther("9200"));
    await rules.triggerSafetyExit(ASSET_GOLD);
    await rules.startRecoveryMonitoring(ASSET_GOLD);
  }

  async function submitPassingAssessment(overrides = {}) {
    const now = overrides.assessmentTimestamp ?? (await latestTimestamp());
    const price = overrides.submittedPrice ?? ABOVE_HURDLE;
    await setOraclePrices(price, now);
    return coordinator.submitAssessment(ASSET_GOLD, price, now);
  }

  beforeEach(async function () {
    [owner] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergency = await EmergencyController.deploy();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();

    const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
    oracle = await OracleManagerV2.deploy(await emergency.getAddress());

    await setOraclePrices(HWM);
    await oracle.registerAssetFeed(
      ASSET_GOLD,
      await primary.getAddress(),
      await backup.getAddress(),
      HEARTBEAT,
      0
    );

    ({ rules, coordinator } = await deployRulesEngineWithCoordinator(
      await oracle.getAddress(),
      await emergency.getAddress(),
      owner
    ));

    await rules.registerAsset(ASSET_GOLD, HWM);
  });

  describe("RC-INT-01 full recovery path", function () {
    it("completes safety exit through recovery monitor to ACTIVE", async function () {
      await enterRecoveryMonitor();
      await submitPassingAssessment();

      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(true);

      await expect(rules.triggerRecovery(ASSET_GOLD))
        .to.emit(rules, "RecoveryTriggered")
        .to.emit(rules, "RecoveryConditionsMet");

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.currentState).to.equal(0n);
      expect(sleeve.highWaterMark).to.equal(ABOVE_HURDLE);
    });
  });

  describe("RC-INT-02 missing coordinator updates", function () {
    it("blocks triggerRecovery until coordinator sets flags", async function () {
      await enterRecoveryMonitor();

      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
      await expect(rules.triggerRecovery(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "RecoveryConditionsNotMet"
      );
    });
  });

  describe("RC-INT-03 stale oracle blocks recovery", function () {
    it("blocks assessments and recovery when oracle data is stale", async function () {
      await enterRecoveryMonitor();

      const stale = (await latestTimestamp()) - HEARTBEAT - 200n;
      await primary.setPriceData(ABOVE_HURDLE, stale);
      await backup.setPriceData(ABOVE_HURDLE, stale);

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "PrimaryOracleUnhealthy");

      await expect(rules.triggerRecovery(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "RecoveryConditionsNotMet"
      );
    });
  });

  describe("RC-INT-04 deviation blocks recovery", function () {
    it("blocks recovery progress while deviationDetected is true", async function () {
      await enterRecoveryMonitor();
      await backup.setPriceData(ethers.parseEther("8000"), await latestTimestamp());

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "OracleDisagreement");

      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
    });
  });

  describe("RC-INT-05 pause blocks assessments", function () {
    it("halts coordinator writes during global pause while views remain available", async function () {
      await enterRecoveryMonitor();
      await emergency.activatePause(ethers.id("RC-INT-PAUSE"), "pause");

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "ProtocolOperationsPaused");

      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
      expect(await rules.getRecoveryConditionFlags(ASSET_GOLD)).to.not.be.undefined;
    });
  });

  describe("RC-INT-06 resume and complete recovery", function () {
    it("allows recovery after resume when conditions are subsequently met", async function () {
      await enterRecoveryMonitor();
      await emergency.activatePause(ethers.id("RC-INT-RESUME"), "pause");
      await emergency.startIncidentReview();
      await emergency.resumeOperations();

      await submitPassingAssessment();
      await expect(rules.triggerRecovery(ASSET_GOLD)).to.emit(rules, "RecoveryTriggered");
    });
  });

  describe("RC-INT-07 backup-only failover blocked", function () {
    it("blocks assessment when only backup oracle is healthy", async function () {
      await enterRecoveryMonitor();

      const now = await latestTimestamp();
      const stale = now - HEARTBEAT - 100n;
      await primary.setPriceData(ABOVE_HURDLE, stale);
      await backup.setPriceData(ABOVE_HURDLE, now);
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "PrimaryOracleUnhealthy");
    });
  });
});
