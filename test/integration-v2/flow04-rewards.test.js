const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  deployV2Stack,
  activateGlobalPause,
  resumeGlobalOperations,
} = require("./helpers/deploy");
const { advanceForRewardAmount } = require("../helpers/rewardsTiming");

/**
 * FLOW 4: RewardsManagerV2
 */
describe("Integration V2 FLOW 4: RewardsManagerV2", function () {
  let token;
  let rewards;
  let owner;
  let participant;
  let emergencyController;

  const ACCRUAL_BASIS = ethers.parseEther("250000");
  const REWARD_AMOUNT = ethers.parseEther("1250");

  let start;
  let end;

  beforeEach(async function () {
    [owner, participant] = await ethers.getSigners();

    ({ token, rewards, emergencyController } = await deployV2Stack());

    const latest = await ethers.provider.getBlock("latest");
    start = BigInt(latest.timestamp) + 3600n;
    end = start + 180n * 24n * 60n * 60n;

    await rewards.registerParticipant(participant.address, start, end, ACCRUAL_BASIS);
    await advanceForRewardAmount(start, ACCRUAL_BASIS, REWARD_AMOUNT);
    await rewards.updateRewardBalance(participant.address, REWARD_AMOUNT);
    await token.transfer(await rewards.getAddress(), REWARD_AMOUNT);
  });

  it("runs claim flow in NORMAL state", async function () {
    const balanceBefore = await token.balanceOf(participant.address);
    await expect(rewards.connect(participant).claimRewards()).to.emit(rewards, "RewardsClaimed");
    expect(await token.balanceOf(participant.address) - balanceBefore).to.equal(REWARD_AMOUNT);
    expect((await rewards.getParticipant(participant.address)).status).to.equal(1n);
  });

  it("blocks claims during pause but allows views", async function () {
    await activateGlobalPause(emergencyController);

    await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
      rewards,
      "ProtocolOperationsPaused"
    );

    expect(await rewards.getRewardBalance(participant.address)).to.equal(REWARD_AMOUNT);
    expect(await rewards.getRewardPoolBalance()).to.equal(REWARD_AMOUNT);
  });

  it("restores claims after resume", async function () {
    await activateGlobalPause(emergencyController);
    await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
      rewards,
      "ProtocolOperationsPaused"
    );

    await resumeGlobalOperations(emergencyController);

    await expect(rewards.connect(participant).claimRewards()).to.emit(rewards, "RewardsClaimed");
    expect(await token.balanceOf(participant.address)).to.equal(REWARD_AMOUNT);
  });
});
