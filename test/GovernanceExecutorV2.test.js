const { expect } = require("chai");
const { ethers } = require("hardhat");
const { ASSET_GOLD } = require("./helpers/constants");
const {
  ACTION,
  oracleSetHeartbeat,
  oracleSetDeviation,
  allocationUpdate,
  treasurySetWallet,
  oracleUpdatePrimary,
  oracleRegisterAsset,
  rewardsRegisterParticipant,
  rewardsUpdateBalance,
  rewardsExpireParticipant,
} = require("./helpers/governanceActions");
const { advanceForRewardAmount } = require("./helpers/rewardsTiming");
const {
  deployGovernanceWithExecutor,
  transferModuleOwnershipToExecutor,
} = require("./helpers/deployGovernanceStack");

describe("GovernanceExecutorV2", function () {
  let owner;
  let emergency;
  let oracle;
  let allocation;
  let treasury;
  let rules;
  let governance;
  let executor;
  let rewards;
  let token;
  let participant;
  let primary;
  let backup;
  let newPrimary;
  let silverPrimary;
  let silverBackup;

  const HEARTBEAT = 3600n;
  const HWM = ethers.parseEther("10000");

  beforeEach(async function () {
    [owner, participant] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergency = await EmergencyController.deploy();

    const MockPriceFeed = await ethers.getContractFactory("MockPriceFeed");
    primary = await MockPriceFeed.deploy();
    backup = await MockPriceFeed.deploy();
    newPrimary = await MockPriceFeed.deploy();

    const now = BigInt((await ethers.provider.getBlock("latest")).timestamp);
    await primary.setPriceData(HWM, now);
    await backup.setPriceData(HWM, now);
    await newPrimary.setPriceData(HWM, now);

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

    const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
    const wallets = await ethers.getSigners();
    treasury = await TreasuryManagerV2.deploy(
      wallets[1].address,
      wallets[2].address,
      wallets[3].address,
      wallets[4].address,
      wallets[5].address,
      await emergency.getAddress()
    );

    const { deployRulesEngineWithCoordinator } = require("./helpers/deployRecoveryStack");
    ({ rules } = await deployRulesEngineWithCoordinator(
      await oracle.getAddress(),
      await emergency.getAddress(),
      owner
    ));

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();
    const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
    rewards = await RewardsManagerV2.deploy(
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

    silverPrimary = await MockPriceFeed.deploy();
    silverBackup = await MockPriceFeed.deploy();
    await silverPrimary.setPriceData(HWM, now);
    await silverBackup.setPriceData(HWM, now);
  });

  async function bindAndExecute(actions) {
    await governance.createProposal("Test", "Executor unit test");
    await governance.approveProposal(1n, actions);
    const duration = await governance.timelockDuration();
    await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
    await ethers.provider.send("evm_mine", []);
    return governance.executeProposal(1n, actions);
  }

  describe("GE-01 constructor", function () {
    it("stores immutable governanceV2 and emergencyController", async function () {
      expect(await executor.governanceV2()).to.equal(await governance.getAddress());
      expect(await executor.emergencyController()).to.equal(await emergency.getAddress());
    });

    it("reverts ZeroAddress for missing dependency", async function () {
      const GovernanceExecutorV2 = await ethers.getContractFactory("GovernanceExecutorV2");
      await expect(
        GovernanceExecutorV2.deploy(
          ethers.ZeroAddress,
          await emergency.getAddress(),
          await oracle.getAddress(),
          await allocation.getAddress(),
          await treasury.getAddress(),
          await rules.getAddress(),
          await rewards.getAddress()
        )
      ).to.be.revertedWithCustomError(GovernanceExecutorV2, "ZeroAddress");
    });

    it("stores immutable rewardsManager reference", async function () {
      expect(await executor.rewardsManager()).to.equal(await rewards.getAddress());
    });
  });

  describe("GE-02 unauthorized caller", function () {
    it("rejects calls from non-GovernanceV2 caller", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 7200n)];
      await expect(
        executor.executeProposalActions(1n, actions)
      ).to.be.revertedWithCustomError(executor, "UnauthorizedGovernanceCaller");
    });
  });

  describe("GE-03 emergency gating", function () {
    it("rejects execution when emergency is not NORMAL", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 7200n)];
      await governance.createProposal("Pause", "Emergency gate");
      await governance.approveProposal(1n, actions);
      await emergency.activatePause(ethers.id("GE-03"), "pause");

      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });
  });

  describe("GE-04 unknown action type", function () {
    it("reverts UnknownActionType for unsupported selector", async function () {
      const actions = [{ actionType: 99, encodedParams: "0x" }];
      await governance.createProposal("Unknown", "Bad action");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "UnknownActionType"
      );
    });
  });

  describe("GE-05 actionsHash mismatch", function () {
    it("reverts when execution payload does not match approved hash", async function () {
      const approved = [oracleSetHeartbeat(ASSET_GOLD, 7200n)];
      const mismatched = [oracleSetHeartbeat(ASSET_GOLD, 5400n)];

      await governance.createProposal("Hash", "Mismatch");
      await governance.approveProposal(1n, approved);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, mismatched)).to.be.revertedWithCustomError(
        governance,
        "ActionsHashMismatch"
      );
    });
  });

  describe("GE-06 oracle heartbeat", function () {
    it("executes allowlisted setHeartbeat with valid params", async function () {
      const actions = [oracleSetHeartbeat(ASSET_GOLD, 7200n)];
      await bindAndExecute(actions);

      const config = await oracle.getAssetFeedConfig(ASSET_GOLD);
      expect(config.heartbeatSeconds).to.equal(7200n);
    });
  });

  describe("GE-07 allocation update", function () {
    it("executes allowlisted updateAllocation with valid BPS sum", async function () {
      const actions = [
        allocationUpdate({
          goldBps: 3000n,
          sovereignBps: 2500n,
          usdcBps: 2000n,
          cryptoBps: 1500n,
          metalsBps: 1000n,
        }),
      ];
      await bindAndExecute(actions);

      const targets = await allocation.getTargetAllocations();
      expect(targets.goldBps).to.equal(3000n);
      expect(await allocation.getTotalAllocation()).to.equal(10000n);
    });
  });

  describe("GE-08 treasury wallet", function () {
    it("executes allowlisted treasury wallet update", async function () {
      const [, newOps] = await ethers.getSigners();
      const actions = [treasurySetWallet(0, newOps.address)];
      await bindAndExecute(actions);
      expect(await treasury.operationsWallet()).to.equal(newOps.address);
    });
  });

  describe("GE-09 treasury zero address", function () {
    it("reverts when treasury wallet is zero", async function () {
      const actions = [treasurySetWallet(1, ethers.ZeroAddress)];
      await governance.createProposal("Treasury", "Zero wallet");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidContractAddress"
      );
    });
  });

  describe("GE-10 oracle non-contract feed", function () {
    it("reverts when oracle feed update targets a non-contract address", async function () {
      const actions = [oracleUpdatePrimary(ASSET_GOLD, "0x000000000000000000000000000000000000dead")];
      await governance.createProposal("Oracle", "Bad feed");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidContractAddress"
      );
    });
  });

  describe("GE-12 oracle register asset", function () {
    it("executes ORACLE_REGISTER_ASSET_V1 for a new asset", async function () {
      const assetSilver = ethers.id("SILVER");
      const actions = [
        oracleRegisterAsset(
          assetSilver,
          await silverPrimary.getAddress(),
          await silverBackup.getAddress(),
          7200n,
          0
        ),
      ];
      await bindAndExecute(actions);

      const config = await oracle.getAssetFeedConfig(assetSilver);
      expect(config.primaryFeed).to.equal(await silverPrimary.getAddress());
      expect(config.heartbeatSeconds).to.equal(7200n);
    });

    it("reverts when heartbeat is out of bounds", async function () {
      const actions = [
        oracleRegisterAsset(
          ethers.id("PLATINUM"),
          await silverPrimary.getAddress(),
          await silverBackup.getAddress(),
          30n,
          0
        ),
      ];
      await governance.createProposal("Oracle", "Bad heartbeat");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidHeartbeatBounds"
      );
    });

    it("reverts when asset id is zero", async function () {
      const actions = [
        oracleRegisterAsset(
          ethers.ZeroHash,
          await silverPrimary.getAddress(),
          await silverBackup.getAddress(),
          3600n,
          0
        ),
      ];
      await governance.createProposal("Oracle", "Zero asset");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidAssetId"
      );
    });

    it("reverts when primary and backup feeds are identical", async function () {
      const feed = await silverPrimary.getAddress();
      const actions = [oracleRegisterAsset(ethers.id("COPPER"), feed, feed, 3600n, 0)];
      await governance.createProposal("Oracle", "Duplicate feeds");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "DuplicateFeedAddresses"
      );
    });
  });

  describe("GE-13 rewards administration", function () {
    const ACCRUAL_BASIS = ethers.parseEther("100000");
    const REWARD_AMOUNT = ethers.parseEther("250");
    let rewardStart;
    let rewardEnd;

    beforeEach(async function () {
      const latest = await ethers.provider.getBlock("latest");
      rewardStart = BigInt(latest.timestamp) + 3600n;
      rewardEnd = rewardStart + 365n * 24n * 60n * 60n;
    });

    it("reverts REWARDS_REGISTER_PARTICIPANT_V1 for zero wallet", async function () {
      const actions = [
        rewardsRegisterParticipant(ethers.ZeroAddress, rewardStart, rewardEnd, ACCRUAL_BASIS),
      ];
      await governance.createProposal("Rewards", "Zero wallet");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidContractAddress"
      );
    });

    it("executes REWARDS_REGISTER_PARTICIPANT_V1", async function () {
      const actions = [
        rewardsRegisterParticipant(participant.address, rewardStart, rewardEnd, ACCRUAL_BASIS),
      ];
      await bindAndExecute(actions);
      expect(await rewards.isParticipantRegistered(participant.address)).to.equal(true);
    });

    async function executeProposal(proposalId, actions) {
      await governance.createProposal(`P${proposalId}`, "Rewards admin");
      await governance.approveProposal(proposalId, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);
      return governance.executeProposal(proposalId, actions);
    }

    it("executes REWARDS_UPDATE_BALANCE_V1 within accrual cap", async function () {
      await bindAndExecute([
        rewardsRegisterParticipant(participant.address, rewardStart, rewardEnd, ACCRUAL_BASIS),
      ]);
      await advanceForRewardAmount(rewardStart, ACCRUAL_BASIS, REWARD_AMOUNT);

      const actions = [rewardsUpdateBalance(participant.address, REWARD_AMOUNT)];
      await executeProposal(2n, actions);
      expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT);
    });

    it("reverts REWARDS_EXPIRE_PARTICIPANT_V1 for zero wallet", async function () {
      const actions = [rewardsExpireParticipant(ethers.ZeroAddress)];
      await governance.createProposal("Rewards", "Zero expire");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        executor,
        "InvalidContractAddress"
      );
    });

    it("executes REWARDS_EXPIRE_PARTICIPANT_V1", async function () {
      await bindAndExecute([
        rewardsRegisterParticipant(participant.address, rewardStart, rewardEnd, ACCRUAL_BASIS),
      ]);

      const actions = [rewardsExpireParticipant(participant.address)];
      await executeProposal(2n, actions);
      expect((await rewards.getParticipant(participant.address)).status).to.equal(2n);
    });

    it("reverts rewards update when accrual cap exceeded", async function () {
      await bindAndExecute([
        rewardsRegisterParticipant(participant.address, rewardStart, rewardEnd, ACCRUAL_BASIS),
      ]);
      await advanceForRewardAmount(rewardStart, ACCRUAL_BASIS, REWARD_AMOUNT);

      const actions = [rewardsUpdateBalance(participant.address, REWARD_AMOUNT * 20n)];
      await governance.createProposal("Rewards", "Excessive balance");
      await governance.approveProposal(2n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(2n, actions)).to.be.revertedWithCustomError(
        rewards,
        "InvalidBalanceUpdate"
      );
    });
  });

  describe("GE-11 disallowed action", function () {
    it("reverts for disallowed action such as distributeFees encoding", async function () {
      const distributeSelector = ethers.id("distributeFees()").slice(0, 10);
      const actions = [
        {
          actionType: ACTION.ORACLE_SET_DEVIATION_V1,
          encodedParams: ethers.AbiCoder.defaultAbiCoder().encode(
            ["bytes4", "uint256"],
            [distributeSelector, 123n]
          ),
        },
      ];

      await governance.createProposal("Disallowed", "Bad params");
      await governance.approveProposal(1n, actions);
      const duration = await governance.timelockDuration();
      await ethers.provider.send("evm_increaseTime", [Number(duration + 1n)]);
      await ethers.provider.send("evm_mine", []);

      await expect(governance.executeProposal(1n, actions)).to.be.reverted;
      expect(await treasury.operationsWallet()).to.not.equal(ethers.ZeroAddress);
    });
  });
});
