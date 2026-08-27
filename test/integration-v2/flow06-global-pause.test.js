const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  ASSET_GOLD,
  deployV2Stack,
  deployOracleRulesStack,
  setFeedPrices,
  activateGlobalPause,
} = require("./helpers/deploy");
const { advanceForRewardAmount } = require("../helpers/rewardsTiming");

/**
 * FLOW 6: Global pause across V2 operational modules
 */
describe("Integration V2 FLOW 6: Global pause", function () {
  const HWM = ethers.parseEther("10000");
  const TITLE = "Emergency wind-down";
  const DESCRIPTION = "Cancel pending changes during incident";

  const REBALANCE_INPUT = {
    goldBps: 2500n,
    sovereignBps: 2500n,
    usdcBps: 2500n,
    cryptoBps: 1500n,
    metalsBps: 1000n,
  };

  let stack;
  let oracle;
  let rules;
  let allocation;
  let treasury;
  let rewards;
  let governance;
  let token;
  let owner;
  let participant;
  let emergencyController;
  let primary;
  let backup;

  let rewardStart;
  let rewardEnd;

  beforeEach(async function () {
    [owner, participant] = await ethers.getSigners();

    stack = await deployV2Stack();
    stack = await deployOracleRulesStack(HWM, HWM, stack);
    ({
      oracle,
      rules,
      allocation,
      treasury,
      rewards,
      governance,
      token,
      emergencyController,
      primary,
      backup,
    } = stack);

    await governance.createProposal(TITLE, DESCRIPTION);

    const latest = await ethers.provider.getBlock("latest");
    rewardStart = BigInt(latest.timestamp) + 3600n;
    rewardEnd = rewardStart + 365n * 24n * 60n * 60n;
    const rewardAmount = ethers.parseEther("100");
    await rewards.registerParticipant(participant.address, rewardStart, rewardEnd, ethers.parseEther("100000"));
    await advanceForRewardAmount(rewardStart, ethers.parseEther("100000"), rewardAmount);
    await rewards.updateRewardBalance(participant.address, rewardAmount);
    await token.transfer(await rewards.getAddress(), rewardAmount);

    await owner.sendTransaction({ to: await treasury.getAddress(), value: 10_000n });

    await activateGlobalPause(emergencyController);
  });

  it("blocks protected mutators across all V2 modules", async function () {
    await expect(
      oracle.registerAssetFeed(
        ethers.id("SILVER"),
        await primary.getAddress(),
        await backup.getAddress(),
        3600n,
        0
      )
    ).to.be.revertedWithCustomError(oracle, "ProtocolOperationsPaused");

    await expect(rules.updateHighWaterMark(ASSET_GOLD)).to.be.revertedWithCustomError(
      rules,
      "ProtocolOperationsPaused"
    );

    await expect(allocation.generateRebalancePlan(REBALANCE_INPUT)).to.be.revertedWithCustomError(
      allocation,
      "ProtocolOperationsPaused"
    );

    await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
      treasury,
      "ProtocolOperationsPaused"
    );

    await expect(rewards.connect(participant).claimRewards()).to.be.revertedWithCustomError(
      rewards,
      "ProtocolOperationsPaused"
    );

    await expect(governance.approveProposal(1n, [stack.governanceNoopAction])).to.be.revertedWithCustomError(
      governance,
      "ProtocolOperationsPaused"
    );
  });

  it("allows monitoring views across modules during PAUSED", async function () {
    expect(await oracle.isAssetRegistered(ASSET_GOLD)).to.equal(true);
    expect(await oracle.getOracleHealth(ASSET_GOLD)).to.not.be.undefined;

    expect(await rules.isSleeveRegistered(ASSET_GOLD)).to.equal(true);
    expect(await rules.getSleeveRecord(ASSET_GOLD)).to.not.be.undefined;
    expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);

    expect(await allocation.validateAllocationModel()).to.equal(true);
    expect(await allocation.getTargetAllocations()).to.not.be.undefined;

    expect(await treasury.OPERATIONS_BPS()).to.equal(4_000n);
    expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(10_000n);

    expect(await rewards.calculateRewards(participant.address)).to.be.gt(0n);
    expect(await rewards.getRewardPoolBalance()).to.equal(ethers.parseEther("100"));

    expect(await governance.proposalExists(1n)).to.equal(true);
    expect(await governance.getProposalStatus(1n)).to.equal(0n);
  });

  it("allows oracle pauseAssetOracle and governance cancelProposal during PAUSED", async function () {
    await expect(oracle.pauseAssetOracle(ASSET_GOLD)).to.emit(oracle, "OraclePaused");

    await expect(governance.cancelProposal(1n)).to.emit(governance, "ProposalCancelled");
    expect(await governance.getProposalStatus(1n)).to.equal(3n);
  });

  it("blocks getValidatedPrice during PAUSED", async function () {
    await setFeedPrices(primary, backup, ethers.parseEther("9500"));
    await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
      oracle,
      "ProtocolOperationsPaused"
    );
  });
});
