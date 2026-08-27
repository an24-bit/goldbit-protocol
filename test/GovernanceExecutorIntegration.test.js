const { expect } = require("chai");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");
const {
  oracleUpdatePrimary,
  oracleSetHeartbeat,
  oracleRegisterAsset,
  actionsHash,
} = require("./helpers/governanceActions");
const {
  deployGovernanceWithExecutor,
  transferModuleOwnershipToExecutor,
} = require("./helpers/deployGovernanceStack");

describe("GovernanceExecutor integration", function () {
  const TITLE = "Oracle primary feed migration";
  const DESCRIPTION = "Governance-bound oracle update";

  let owner;
  let emergency;
  let oracle;
  let allocation;
  let treasury;
  let rules;
  let governance;
  let executor;
  let primary;
  let backup;
  let replacementPrimary;

  const HEARTBEAT = 3600n;
  const HWM = ethers.parseEther("10000");

  beforeEach(async function () {
    [owner] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergency = await EmergencyController.deploy();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();
    replacementPrimary = await MockPriceFeed.deploy();

    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(HWM, now);
    await backup.setPriceData(HWM, now);
    await replacementPrimary.setPriceData(HWM, now);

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
    allocation = await AllocationEngineV2.deploy(await emergency.getAddress());

    const signers = await ethers.getSigners();
    const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
    treasury = await TreasuryManagerV2.deploy(
      signers[1].address,
      signers[2].address,
      signers[3].address,
      signers[4].address,
      signers[5].address,
      await emergency.getAddress()
    );

    const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");
    ({ rules } = await deployRulesEngineWithCoordinator(
      await oracle.getAddress(),
      await emergency.getAddress(),
      owner
    ));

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

  async function approveAndAdvance(actions) {
    await governance.approveProposal(1n, actions);
    const duration = await governance.timelockDuration();
    await time.increase(duration + 1n);
  }

  describe("GE-INT-01 full lifecycle", function () {
    it("create, approve, timelock, execute changes module state", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5400n)];
      await governance.createProposal(TITLE, DESCRIPTION);
      await approveAndAdvance(actions);

      await expect(governance.executeProposal(1n, actions))
        .to.emit(governance, "ProposalExecuted")
        .to.emit(executor, "ActionExecuted");

      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.heartbeatSeconds).to.equal(5400n);
      expect(await governance.getProposalStatus(1n)).to.equal(2n);
    });
  });

  describe("GE-INT-02 execution changes module state", function () {
    it("updates oracle state only after bound execution", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 4800n)];
      await governance.createProposal(TITLE, DESCRIPTION);
      await approveAndAdvance(actions);

      const before = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(before.heartbeatSeconds).to.equal(HEARTBEAT);

      await governance.executeProposal(1n, actions);
      const after = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(after.heartbeatSeconds).to.equal(4800n);
    });
  });

  describe("GE-INT-03 pause blocks execution", function () {
    it("blocks execution during global pause", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5000n)];
      await governance.createProposal(TITLE, DESCRIPTION);
      await approveAndAdvance(actions);

      await emergency.activatePause(ethers.id("GE-INT-03"), "pause");
      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });
  });

  describe("GE-INT-04 cancel prevents execution", function () {
    it("cannot execute a cancelled proposal", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5000n)];
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n, actions);
      await governance.cancelProposal(1n);

      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "ProposalAlreadyCancelled"
      );
    });
  });

  describe("GE-INT-05 timelock enforcement", function () {
    it("reverts execution before timelock expiry", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 5000n)];
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n, actions);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "TimelockNotExpired"
      );
    });
  });

  describe("GE-INT-06 oracle primary feed update", function () {
    it("executes ORACLE_UPDATE_PRIMARY_V1 and changes price source", async function () {
      const actions = [oracleUpdatePrimary(ASSET_GOLD, await replacementPrimary.getAddress())];
      await governance.createProposal("Primary migration", DESCRIPTION);
      await approveAndAdvance(actions);

      await governance.executeProposal(1n, actions);
      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.primaryFeed).to.equal(await replacementPrimary.getAddress());
    });
  });

  describe("GE-INT-08 oracle register via governance", function () {
    it("registers a new asset feed after timelock execution", async function () {
      const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
      const newPrimary = await MockPriceFeed.deploy();
      const newBackup = await MockPriceFeed.deploy();
      const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
      await newPrimary.setPriceData(HWM, now);
      await newBackup.setPriceData(HWM, now);

      const assetSilver = ethers.id("SILVER");
      const actions = [
        oracleRegisterAsset(
          assetSilver,
          await newPrimary.getAddress(),
          await newBackup.getAddress(),
          5400n,
          0
        ),
      ];

      await governance.createProposal("Register silver", DESCRIPTION);
      await approveAndAdvance(actions);
      await governance.executeProposal(1n, actions);

      const config = await oracle.getAssetFeedConfig(assetSilver);
      expect(config.primaryFeed).to.equal(await newPrimary.getAddress());
      expect(config.heartbeatSeconds).to.equal(5400n);
    });
  });

  describe("GE-INT-07 malformed hash", function () {
    it("reverts on hash mismatch and leaves module unchanged", async function () {
      const approved = [oracleSetHeartbeat(ASSET_GOLD, 4500n)];
      const malformed = [oracleSetHeartbeat(ASSET_GOLD, 4600n)];

      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n, approved);
      expect(await governance.getProposalActionsHash(1n)).to.equal(actionsHash(approved));

      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      const before = await oracle.getAssetFeedConfig(ASSET_GOLD);
      await expect(governance.executeProposal(1n, malformed)).to.be.revertedWithCustomError(
        governance,
        "ActionsHashMismatch"
      );
      const after = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(after.heartbeatSeconds).to.equal(before.heartbeatSeconds);
    });
  });
});
