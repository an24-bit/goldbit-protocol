const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("RewardsManager", function () {
  let rewards;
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

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    const RewardsManager = await ethers.getContractFactory("RewardsManager");
    rewards = await RewardsManager.deploy(await token.getAddress());

    const latest = await ethers.provider.getBlock("latest");
    start = BigInt(latest.timestamp) + 3600n;
    end = start + 365n * 24n * 60n * 60n;
  });

  async function registerParticipant() {
    return rewards.registerParticipant(participant.address, start, end, ACCRUAL_BASIS);
  }

  describe("registration", function () {
    it("registers participant", async function () {
      await expect(registerParticipant()).to.emit(rewards, "ParticipantRegistered");

      expect(await rewards.isParticipantRegistered(participant.address)).to.equal(true);
      const record = await rewards.getParticipant(participant.address);
      expect(record.accrualBasis).to.equal(ACCRUAL_BASIS);
      expect(record.status).to.equal(0n);
    });

    it("reverts duplicate registration", async function () {
      await registerParticipant();
      await expect(registerParticipant()).to.be.revertedWithCustomError(
        rewards,
        "ParticipantAlreadyRegistered"
      );
    });

    it("reverts registration from non-owner", async function () {
      await expect(
        rewards
          .connect(stranger)
          .registerParticipant(participant.address, start, end, ACCRUAL_BASIS)
      ).to.be.revertedWithCustomError(rewards, "OwnableUnauthorizedAccount");
    });
  });

  describe("reward calculation", function () {
    it("returns zero before vesting starts accrual window elapses", async function () {
      await registerParticipant();
      expect(await rewards.calculateRewards(participant.address)).to.equal(0n);
    });

    it("returns positive pending after time elapses", async function () {
      await registerParticipant();
      await time.increase(30n * 24n * 60n * 60n);

      const pending = await rewards.calculateRewards(participant.address);
      expect(pending).to.be.gt(0n);
    });
  });

  describe("reward claiming", function () {
    beforeEach(async function () {
      await registerParticipant();
      await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
      await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);
    });

    it("claims rewards and marks status claimed", async function () {
      await expect(rewards.connect(participant).claimRewards())
        .to.emit(rewards, "RewardsClaimed");

      expect(await token.balanceOf(participant.address)).to.equal(REWARD_AMOUNT);
      expect(await rewards.getRewardBalance(participant.address)).to.equal(0n);

      const record = await rewards.getParticipant(participant.address);
      expect(record.status).to.equal(1n);
      expect(record.totalRewardsEarned).to.equal(REWARD_AMOUNT);
    });

    it("reverts claim with zero balance", async function () {
      await rewards.updateRewardBalance(participant.address, 0n);
      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ZeroRewardBalance"
      );
    });

    it("reverts claim with insufficient pool funds", async function () {
      const RewardsManager = await ethers.getContractFactory("RewardsManager");
      const unfundedRewards = await RewardsManager.deploy(await token.getAddress());
      await unfundedRewards.registerParticipant(participant.address, start, end, ACCRUAL_BASIS);
      await unfundedRewards.updateRewardBalance(participant.address, REWARD_AMOUNT);

      await expect(unfundedRewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        unfundedRewards,
        "InsufficientRewardFunds"
      );
    });
  });

  describe("expiry handling", function () {
    it("expires participant via owner", async function () {
      await registerParticipant();
      await expect(rewards.expireParticipant(participant.address)).to.emit(
        rewards,
        "RewardExpired"
      );

      const record = await rewards.getParticipant(participant.address);
      expect(record.status).to.equal(2n);
    });

    it("reverts claim after expiry", async function () {
      await registerParticipant();
      await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
      await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);
      await rewards.expireParticipant(participant.address);

      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ParticipantRewardExpired"
      );
    });

    it("reverts claim after vesting end timestamp", async function () {
      await registerParticipant();
      await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
      await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);

      await time.increaseTo(end + 1n);

      await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
        rewards,
        "ParticipantRewardExpired"
      );
    });
  });
});
