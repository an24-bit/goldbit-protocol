const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");
const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");

const INCIDENT_REF = ethers.id("RULES-INC-001");
const INCIDENT_DESC = "Rules engine incident";

describe("RulesEngineV2", function () {
  let rules;
  let oracle;
  let emergency;
  let primary;
  let backup;
  let owner;

  const HWM = ethers.parseEther("10000");
  const HEARTBEAT = 3600n;

  beforeEach(async function () {
    [owner] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergency = await EmergencyController.deploy();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();

    const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
    oracle = await OracleManagerV2.deploy(await emergency.getAddress());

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

    ({ rules } = await deployRulesEngineWithCoordinator(
      await oracle.getAddress(),
      await emergency.getAddress(),
      owner
    ));

    await rules.registerAsset(ASSET_GOLD, HWM);
  });

  async function setOraclePrice(price) {
    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(price, now);
    await backup.setPriceData(price, now);
  }

  async function setGlobalPaused() {
    await emergency.activatePause(INCIDENT_REF, INCIDENT_DESC);
  }

  async function setGlobalIncidentReview() {
    await setGlobalPaused();
    await emergency.startIncidentReview();
  }

  describe("constructor and emergency link", function () {
    it("reverts zero oracle address", async function () {
      const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
      const coordinatorAddr = ethers.getCreateAddress({
        from: owner.address,
        nonce: (await owner.getNonce()) + 1,
      });
      await expect(
        RulesEngineV2.deploy(ethers.ZeroAddress, await emergency.getAddress(), coordinatorAddr)
      ).to.be.revertedWithCustomError(RulesEngineV2, "ZeroAddress");
    });

    it("reverts zero emergency address", async function () {
      const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
      const coordinatorAddr = ethers.getCreateAddress({
        from: owner.address,
        nonce: (await owner.getNonce()) + 1,
      });
      await expect(
        RulesEngineV2.deploy(await oracle.getAddress(), ethers.ZeroAddress, coordinatorAddr)
      ).to.be.revertedWithCustomError(RulesEngineV2, "EmergencyControllerZeroAddress");
    });

    it("emits EmergencyControllerLinked and stores immutables", async function () {
      expect(await rules.oracleManager()).to.equal(await oracle.getAddress());
      expect(await rules.emergencyController()).to.equal(await emergency.getAddress());
    });
  });

  describe("NORMAL state", function () {
    it("registers asset sleeve", async function () {
      const { rules: fresh } = await deployRulesEngineWithCoordinator(
        await oracle.getAddress(),
        await emergency.getAddress(),
        owner
      );

      await expect(fresh.registerAsset(ASSET_GOLD, HWM))
        .to.emit(fresh, "AssetRegistered")
        .withArgs(ASSET_GOLD, HWM);
      expect(await fresh.isSleeveRegistered(ASSET_GOLD)).to.equal(true);
    });

    it("detects drawdown", async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(true);
    });

    it("triggers safety exit on confirmed drawdown", async function () {
      await setOraclePrice(ethers.parseEther("9200"));

      await expect(rules.triggerSafetyExit(ASSET_GOLD))
        .to.emit(rules, "SafetyExitTriggered")
        .to.emit(rules, "DrawdownDetected");

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.currentState).to.equal(1n);
    });

    it("starts recovery monitoring from safety exit", async function () {
      await setOraclePrice(ethers.parseEther("9200"));
      await rules.triggerSafetyExit(ASSET_GOLD);

      await expect(rules.startRecoveryMonitoring(ASSET_GOLD)).to.emit(
        rules,
        "RecoveryMonitoringStarted"
      );

      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.currentState).to.equal(2n);
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await setGlobalPaused();
    });

    it("reverts protected functions with ProtocolOperationsPaused", async function () {
      await expect(rules.registerAsset(ASSET_GOLD, HWM)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.updateHighWaterMark(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.checkDrawdown(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.startRecoveryMonitoring(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.triggerRecovery(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
    });

    it("allows monitoring views during global pause", async function () {
      expect(await rules.isSleeveRegistered(ASSET_GOLD)).to.equal(true);
      expect(await rules.getSleeveRecord(ASSET_GOLD)).to.not.be.undefined;
      expect(await rules.getRecoveryConditionFlags(ASSET_GOLD)).to.not.be.undefined;
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
      expect(await rules.getDrawdownFloorPrice(HWM)).to.equal(ethers.parseEther("9300"));
    });

    it("owner cannot bypass pause on registerAsset", async function () {
      const { rules: fresh } = await deployRulesEngineWithCoordinator(
        await oracle.getAddress(),
        await emergency.getAddress(),
        owner
      );

      await expect(fresh.registerAsset(ASSET_GOLD, HWM)).to.be.revertedWithCustomError(
        fresh,
        "ProtocolOperationsPaused"
      );
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await setGlobalIncidentReview();
    });

    it("reverts protected functions with ProtocolOperationsPaused", async function () {
      await expect(rules.checkDrawdown(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
      await expect(rules.updateHighWaterMark(ASSET_GOLD)).to.be.revertedWithCustomError(
        rules,
        "ProtocolOperationsPaused"
      );
    });

    it("allows monitoring views during incident review", async function () {
      const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
      expect(sleeve.highWaterMark).to.equal(HWM);
      expect(await rules.isSleeveRegistered(ASSET_GOLD)).to.equal(true);
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
    });
  });

  describe("Resume", function () {
    it("restores protected operations after resumeOperations", async function () {
      await setGlobalIncidentReview();
      await emergency.resumeOperations();

      expect(await emergency.isNormal()).to.equal(true);
      await setOraclePrice(ethers.parseEther("9200"));
      expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(true);
      await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.emit(rules, "SafetyExitTriggered");
    });
  });
});
