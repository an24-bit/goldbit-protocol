const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { advanceForRewardAmount } = require("./helpers/rewardsTiming");

const INCIDENT_REF = ethers.id("REWARDS-INC-001");
const INCIDENT_DESC = "Rewards incident";

describe("RewardsManagerV2", function () {
  let rewards;
  let emergencyController;
  let token;
  let owner;
  let participant;
  let stranger;

  const ACCRUAL_BASIS = ethers.parseEther("100000");
  const REWARD_AMOUNT = ethers.parseEther("500");

  let start;
  let end;

  beforeEach(async function () {
    [owner, participant, stranger] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergencyController = await EmergencyController.deploy();

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
    rewards = await RewardsManagerV2.deploy(
      await token.getAddress(),
      await emergencyController.getAddress()
    );

    const latest = await ethers.provider.getBlock("latest");
    start = BigInt(latest.timestamp) + 3600n;
    end = start + 365n * 24n * 60n * 60n;
  });

  async function registerParticipant() {
    return rewards.registerParticipant(participant.address, start, end, ACCRUAL_BASIS);
  }

  async function fundAndBalance() {
    await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
    await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
    await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);
  }

  async function setGlobalPaused() {
    await emergencyController.activatePause(INCIDENT_REF, INCIDENT_DESC);
  }

  async function setGlobalIncidentReview() {
    await setGlobalPaused();
    await emergencyController.startIncidentReview();
  }

  describe("constructor and emergency link", function () {
    it("reverts zero emergency address", async function () {
      const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
      await expect(
        RewardsManagerV2.deploy(await token.getAddress(), ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(RewardsManagerV2, "EmergencyControllerZeroAddress");
    });

    it("stores immutable emergency reference", async function () {
      expect(await rewards.emergencyController()).to.equal(
        await emergencyController.getAddress()
      );
    });
  });

  describe("NORMAL state", function () {
    it("registers participant", async function () {
      await expect(registerParticipant()).to.emit(rewards, "ParticipantRegistered");
      expect(await rewards.isParticipantRegistered(participant.address)).to.equal(true);
    });

    it("updates reward balance within accrual cap", async function () {
      await registerParticipant();
      await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
      await expect(rewards.updateRewardBalance(participant.address, REWARD_AMOUNT))
        .to.emit(rewards, "RewardBalanceUpdated")
        .withArgs(participant.address, 0n, REWARD_AMOUNT);
      expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT);
    });

    it("claims rewards", async function () {
      await registerParticipant();
      await fundAndBalance();

      await expect(rewards.connect(participant).claimRewards()).to.emit(rewards, "RewardsClaimed");
      expect(await token.balanceOf(participant.address)).to.equal(REWARD_AMOUNT);
      const record = await rewards.getParticipant(participant.address);
      expect(record.status).to.equal(1n);
    });

    it("expires participant via owner", async function () {
      await registerParticipant();
      await expect(rewards.expireParticipant(participant.address)).to.emit(
        rewards,
        "RewardExpired"
      );
      expect((await rewards.getParticipant(participant.address)).status).to.equal(2n);
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await registerParticipant();
      await fundAndBalance();
      await setGlobalPaused();
    });

    it("reverts registration with ProtocolOperationsPaused", async function () {
      const RewardsManagerV2 = await ethers.getContractFactory("RewardsManagerV2");
      const fresh = await RewardsManagerV2.deploy(
        await token.getAddress(),
        await emergencyController.getAddress()
      );

      await expect(
        fresh.registerParticipant(stranger.address, start, end, ACCRUAL_BASIS)
      ).to.be.revertedWithCustomError(fresh, "ProtocolOperationsPaused");
    });

    it("reverts updates and expiry with ProtocolOperationsPaused", async function () {
      await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT * 2n);
      await expect(
        rewards.updateRewardBalance(participant.address, REWARD_AMOUNT * 2n)
      ).to.be.revertedWithCustomError(rewards, "ProtocolOperationsPaused");

      await expect(rewards.expireParticipant(participant.address)).to.be.revertedWithCustomError(
        rewards,
        "ProtocolOperationsPaused"
      );

      await expect(rewards.emitRewardsCalculated(participant.address)).to.be.revertedWithCustomError(
        rewards,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts claims with ProtocolOperationsPaused", async function () {
      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ProtocolOperationsPaused"
      );
    });

    it("allows monitoring views during global pause", async function () {
      expect(await rewards.isParticipantRegistered(participant.address)).to.equal(true);
      expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT);
      expect(await rewards.getParticipant(participant.address)).to.not.be.undefined;
      expect(await rewards.getRewardPoolBalance()).to.equal(REWARD_AMOUNT);
      expect(await rewards.calculateRewards(participant.address)).to.be.gt(0n);
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await registerParticipant();
      await fundAndBalance();
      await setGlobalIncidentReview();
    });

    it("reverts claims with ProtocolOperationsPaused", async function () {
      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ProtocolOperationsPaused"
      );
    });

    it("allows monitoring views during incident review", async function () {
      expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT);
      expect(await rewards.isParticipantRegistered(participant.address)).to.equal(true);
      expect(await rewards.getRewardPoolBalance()).to.equal(REWARD_AMOUNT);
    });
  });

  describe("accrual enforcement", function () {
    it("reverts when balance exceeds max accrual at current time", async function () {
      await registerParticipant();
      await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
      const excessive = REWARD_AMOUNT * 10n;
      await expect(
        rewards.updateRewardBalance(participant.address, excessive)
      ).to.be.revertedWithCustomError(rewards, "InvalidBalanceUpdate");
    });

    it("reverts when increase exceeds pending accrual since last update", async function () {
      await registerParticipant();
      await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
      await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT / 2n);

      await expect(
        rewards.updateRewardBalance(participant.address, REWARD_AMOUNT)
      ).to.be.revertedWithCustomError(rewards, "InvalidBalanceUpdate");
    });

    it("allows balance decrease without accrual increase", async function () {
      await registerParticipant();
      await fundAndBalance();
      await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT / 2n);
      expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT / 2n);
    });

    it("exposes maxAccruableBalance view", async function () {
      await registerParticipant();
      expect(await rewards.maxAccruableBalance(participant.address)).to.equal(0n);
      await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
      const maxBalance = await rewards.maxAccruableBalance(participant.address);
      expect(maxBalance).to.be.gte(REWARD_AMOUNT);
    });

    it("reverts balance update before reward start", async function () {
      await registerParticipant();
      await expect(
        rewards.updateRewardBalance(participant.address, REWARD_AMOUNT)
      ).to.be.revertedWithCustomError(rewards, "InvalidBalanceUpdate");
    });

    it("reverts balance update on claimed participant", async function () {
      await registerParticipant();
      await fundAndBalance();
      await rewards.connect(participant).claimRewards();
      await expect(
        rewards.updateRewardBalance(participant.address, REWARD_AMOUNT)
      ).to.be.revertedWithCustomError(rewards, "RewardAlreadyClaimed");
    });

    it("returns zero maxAccruableBalance for unregistered wallet", async function () {
      expect(await rewards.maxAccruableBalance(stranger.address)).to.equal(0n);
    });
  });

  describe("Resume", function () {
    it("restores claims after resumeOperations", async function () {
      await registerParticipant();
      await fundAndBalance();

      await setGlobalIncidentReview();
      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ProtocolOperationsPaused"
      );

      await emergencyController.resumeOperations();
      expect(await emergencyController.isNormal()).to.equal(true);

      await expect(rewards.connect(participant).claimRewards()).to.emit(rewards, "RewardsClaimed");
      expect(await token.balanceOf(participant.address)).to.equal(REWARD_AMOUNT);
    });
  });
});
