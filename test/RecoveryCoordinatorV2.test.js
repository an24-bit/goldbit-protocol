const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");
const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");

const HWM = ethers.parseEther("10000");
const HEARTBEAT = 3600n;
const EXIT_PRICE = ethers.parseEther("9200");
const BELOW_HURDLE = ethers.parseEther("9900");
const ABOVE_HURDLE = ethers.parseEther("10001");

describe("RecoveryCoordinatorV2", function () {
  let owner;
  let emergency;
  let oracle;
  let primary;
  let backup;
  let rules;
  let coordinator;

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
    await setOraclePrices(EXIT_PRICE);
    await rules.triggerSafetyExit(ASSET_GOLD);
    await rules.startRecoveryMonitoring(ASSET_GOLD);
  }

  async function submitAssessment(price, overrides = {}) {
    const now = overrides.assessmentTimestamp ?? (await latestTimestamp());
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
    await enterRecoveryMonitor();
  });

  describe("RC-01 constructor", function () {
    it("stores immutable rulesEngine, oracleManager, and emergencyController", async function () {
      expect(await coordinator.rulesEngine()).to.equal(await rules.getAddress());
      expect(await coordinator.oracleManager()).to.equal(await oracle.getAddress());
      expect(await coordinator.emergencyController()).to.equal(await emergency.getAddress());
    });

    it("reverts ZeroAddress for missing dependency", async function () {
      const RecoveryCoordinatorV2 = await ethers.getContractFactory("RecoveryCoordinatorV2");
      await expect(
        RecoveryCoordinatorV2.deploy(ethers.ZeroAddress, await oracle.getAddress(), await emergency.getAddress())
      ).to.be.revertedWithCustomError(RecoveryCoordinatorV2, "ZeroAddress");
    });
  });

  describe("RC-02 sleeve state", function () {
    it("reverts when sleeve is not in RECOVERY_MONITOR", async function () {
      const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
      const freshCoordinatorAddr = ethers.getCreateAddress({
        from: owner.address,
        nonce: (await owner.getNonce()) + 1,
      });
      const freshRules = await RulesEngineV2.deploy(
        await oracle.getAddress(),
        await emergency.getAddress(),
        freshCoordinatorAddr
      );
      const RecoveryCoordinatorV2 = await ethers.getContractFactory("RecoveryCoordinatorV2");
      const freshCoordinator = await RecoveryCoordinatorV2.deploy(
        await freshRules.getAddress(),
        await oracle.getAddress(),
        await emergency.getAddress()
      );

      await freshRules.registerAsset(ASSET_GOLD, HWM);
      const now = await latestTimestamp();
      await setOraclePrices(ABOVE_HURDLE, now);

      await expect(freshCoordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)).to.be.revertedWithCustomError(
        freshCoordinator,
        "InvalidSleeveState"
      );
    });
  });

  describe("RC-03 reentry hurdle", function () {
    it("sets hurdle to all-time high at safety exit", async function () {
      expect(await rules.getReentryHurdlePrice(ASSET_GOLD)).to.equal(HWM);
      expect(await rules.getAllTimeHigh(ASSET_GOLD)).to.equal(HWM);
    });

    it("marks recovery when validated price clears the hurdle", async function () {
      await submitAssessment(ABOVE_HURDLE);

      const flags = await rules.getRecoveryConditionFlags(ASSET_GOLD);
      expect(flags.priceAboveReentryHurdle).to.equal(true);
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(true);
    });

    it("does not mark recovery when price remains below the hurdle", async function () {
      await submitAssessment(BELOW_HURDLE);

      const flags = await rules.getRecoveryConditionFlags(ASSET_GOLD);
      expect(flags.priceAboveReentryHurdle).to.equal(false);
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
    });
  });

  describe("RC-04 price tolerance", function () {
    it("reverts when submitted price diverges from validated price", async function () {
      const now = await latestTimestamp();
      await setOraclePrices(ABOVE_HURDLE, now);

      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ethers.parseEther("10500"), now)
      ).to.be.revertedWithCustomError(coordinator, "PriceToleranceExceeded");
    });
  });

  describe("RC-05 rules engine write", function () {
    it("writes recovery flags through RulesEngineV2", async function () {
      await expect(submitAssessment(ABOVE_HURDLE)).to.emit(rules, "RecoveryConditionsUpdated");

      const flags = await rules.getRecoveryConditionFlags(ASSET_GOLD);
      expect(flags.priceAboveReentryHurdle).to.equal(true);
    });

    it("reverts when caller is not the recovery coordinator", async function () {
      await expect(
        rules.updateRecoveryConditions(ASSET_GOLD, { priceAboveReentryHurdle: true })
      ).to.be.revertedWithCustomError(rules, "UnauthorizedRecoveryCoordinator");
    });
  });

  describe("RC-06 emergency pause", function () {
    it("blocks assessments during global pause", async function () {
      await emergency.activatePause(ethers.id("RC-PAUSE"), "pause");

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "ProtocolOperationsPaused");
    });
  });

  describe("RC-07 deviation gating", function () {
    it("blocks assessment when oracle deviation is detected", async function () {
      await backup.setPriceData(ethers.parseEther("8000"), await latestTimestamp());

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "OracleDisagreement");
    });
  });

  describe("RC-08 primary health", function () {
    it("blocks assessment when primary oracle is unhealthy", async function () {
      const stale = (await latestTimestamp()) - HEARTBEAT - 100n;
      await primary.setPriceData(ABOVE_HURDLE, stale);

      const now = await latestTimestamp();
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, now)
      ).to.be.revertedWithCustomError(coordinator, "PrimaryOracleUnhealthy");
    });
  });

  describe("RC-09 stale assessment", function () {
    it("reverts when assessmentTimestamp is too old", async function () {
      const now = await latestTimestamp();
      const staleAssessment = now - 3700n;

      await setOraclePrices(ABOVE_HURDLE, now);
      await expect(
        coordinator.submitAssessment(ASSET_GOLD, ABOVE_HURDLE, staleAssessment)
      ).to.be.revertedWithCustomError(coordinator, "StaleAssessment");
    });
  });
});
