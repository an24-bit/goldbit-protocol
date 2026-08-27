const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { ASSET_GOLD } = require("./helpers/constants");
const { oracleSetHeartbeat } = require("./helpers/governanceActions");
const {
  deployGovernanceWithExecutor,
  transferModuleOwnershipToExecutor,
} = require("./helpers/deployGovernanceStack");
const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");

const HEARTBEAT = 3600n;
const HWM = ethers.parseEther("10000");
const FORTY_EIGHT_HOURS = 48n * 60n * 60n;

describe("TimeWarpProtocol", function () {
  describe("TW-01 governance 48h timelock", function () {
    let governance;
    let executor;
    let oracle;
    let emergency;

    beforeEach(async function () {
      const [owner] = await ethers.getSigners();
      const EmergencyController = await ethers.getContractFactory("EmergencyController");
      emergency = await EmergencyController.deploy();

      const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
      const primary = await MockPriceFeed.deploy();
      const backup = await MockPriceFeed.deploy();
      const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
      await primary.setPriceData(HWM, now);
      await backup.setPriceData(HWM, now);

      const OracleManagerV2 = await ethers.getContractFactory("OracleManagerV2");
      oracle = await OracleManagerV2.deploy(await emergency.getAddress());
      await oracle.registerAssetFeed(
        ASSET_GOLD,
        await primary.getAddress(),
        await backup.getAddress(),
        HEARTBEAT,
        0
      );

      const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
      const allocation = await AllocationEngineV2.deploy(await emergency.getAddress());

      const signers = await ethers.getSigners();
      const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
      const treasury = await TreasuryManagerV2.deploy(
        signers[1].address,
        signers[2].address,
        signers[3].address,
        signers[4].address,
        signers[5].address,
        await emergency.getAddress()
      );

      const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");
      const { rules } = await deployRulesEngineWithCoordinator(
        await oracle.getAddress(),
        await emergency.getAddress(),
        owner
      );

      const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
      const token = await GoldbitToken.deploy();
      const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
      const rewards = await RewardsManagerV2.deploy(
        await token.getAddress(),
        await emergency.getAddress()
      );

      ({ governance, executor } = await deployGovernanceWithExecutor(
        await emergency.getAddress(),
        await oracle.getAddress(),
        await allocation.getAddress(),
        await treasury.getAddress(),
        await rules.getAddress(),
        await rewards.getAddress(),
        owner
      ));

      await transferModuleOwnershipToExecutor(
        [oracle, allocation, treasury, rules, rewards],
        executor,
        owner
      );
    });

    it("blocks execution until 48h timelock elapses", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5400n)];
      await governance.createProposal("Timelock", "48h delay");
      await governance.approveProposal(1n, actions);

      const approvedAt = (await governance.getProposal(1n)).approvedAt;
      const duration = await governance.timelockDuration();
      expect(duration).to.equal(FORTY_EIGHT_HOURS);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "TimelockNotExpired"
      );

      await time.increaseTo(approvedAt + duration);
      await expect(governance.executeProposal(1n, actions))
        .to.emit(governance, "ProposalExecuted")
        .to.emit(executor, "ActionExecuted");

      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.heartbeatSeconds).to.equal(5400n);
    });

    it("still blocks execution one hour before timelock expiry", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5000n)];
      await governance.createProposal("Timelock edge", "pre-expiry");
      await governance.approveProposal(1n, actions);

      const expiry = await governance.getTimelockExpiry(1n);
      await time.increaseTo(expiry - 3600n);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "TimelockNotExpired"
      );
    });
  });

  describe("TW-02 recovery hurdle cycle", function () {
    let emergency;
    let oracle;
    let primary;
    let backup;
    let rules;
    let coordinator;
    let owner;

    const ABOVE_HURDLE = ethers.parseEther("10001");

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

    it("blocks recovery reset until price clears the reentry hurdle", async function () {
      await enterRecoveryMonitor();

      const flagsBefore = await rules.getRecoveryConditionFlags(ASSET_GOLD);
      expect(flagsBefore.priceAboveReentryHurdle).to.equal(false);
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);

      await submitPassingAssessment({ submittedPrice: ethers.parseEther("9900") });
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);

      await submitPassingAssessment();
      expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(true);

      await expect(rules.triggerRecovery(ASSET_GOLD)).to.emit(rules, "RecoveryTriggered");
      expect((await rules.getSleeveRecord(ASSET_GOLD)).currentState).to.equal(0n);
    });

    it("preserves RECOVERY_MONITOR until hurdle is cleared", async function () {
      await enterRecoveryMonitor();

      const mid = await rules.getSleeveRecord(ASSET_GOLD);
      expect(mid.currentState).to.equal(2n);

      await submitPassingAssessment();
      await expect(rules.triggerRecovery(ASSET_GOLD)).to.emit(rules, "RecoveryTriggered");
    });
  });
});
