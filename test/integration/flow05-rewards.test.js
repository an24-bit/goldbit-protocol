const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

/**
 * FLOW 5: RewardsManager end-to-end
 */
describe("Integration FLOW 5: RewardsManager", function () {
  let token;
  let rewards;
  let owner;
  let participant;

  const ACCRUAL_BASIS = ethers.parseEther("250000");
  const REWARD_AMOUNT = ethers.parseEther("1250");

  let start;
  let end;

  beforeEach(async function () {
    [owner, participant] = await ethers.getSigners();

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    const RewardsManager = await ethers.getContractFactory("RewardsManager");
    rewards = await RewardsManager.deploy(await token.getAddress());

    const latest = await ethers.provider.getBlock("latest");
    start = BigInt(latest.timestamp) + 3600n;
    end = start + 180n * 24n * 60n * 60n;
  });

  it("runs registration → accrual → claim flow", async function () {
    await expect(
      rewards.registerParticipant(participant.address, start, end, ACCRUAL_BASIS)
    ).to.emit(rewards, "ParticipantRegistered");

    await time.increase(90n * 24n * 60n * 60n);
    const pending = await rewards.calculateRewards(participant.address);
    expect(pending).to.be.gt(0n);

    await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
    await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);

    const balanceBefore = await token.balanceOf(participant.address);
    await expect(rewards.connect(participant).claimRewards()).to.emit(rewards, "RewardsClaimed");

    expect(await token.balanceOf(participant.address) - balanceBefore).to.equal(REWARD_AMOUNT);
    expect(await rewards.getRewardBalance(participant.address)).to.equal(0n);

    const record = await rewards.getParticipant(participant.address);
    expect(record.status).to.equal(1n);
    expect(record.totalRewardsEarned).to.equal(REWARD_AMOUNT);
  });
});
