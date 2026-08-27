const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

/**
 * FLOW 3: Governance → Timelock → Execution
 */
describe("Integration FLOW 3: Governance lifecycle", function () {
  let governance;

  const TITLE = "Protocol parameter update";
  const DESCRIPTION = "Adjust oracle heartbeat configuration";

  beforeEach(async function () {
    const Governance = await ethers.getContractFactory("Governance");
    governance = await Governance.deploy();
  });

  it("executes full proposal lifecycle with timelock", async function () {
    const txCreate = await governance.createProposal(TITLE, DESCRIPTION);
    await expect(txCreate).to.emit(governance, "ProposalCreated");

    const proposalId = 1n;
    expect(await governance.getProposalStatus(proposalId)).to.equal(0n);

    await expect(governance.approveProposal(proposalId)).to.emit(governance, "ProposalApproved");
    expect(await governance.getProposalStatus(proposalId)).to.equal(1n);

    const duration = await governance.timelockDuration();
    expect(await governance.isTimelockExpired(proposalId)).to.equal(false);

    await expect(governance.executeProposal(proposalId)).to.be.revertedWithCustomError(
      governance,
      "TimelockNotExpired"
    );

    await time.increase(duration + 1n);
    expect(await governance.isTimelockExpired(proposalId)).to.equal(true);

    await expect(governance.executeProposal(proposalId)).to.emit(governance, "ProposalExecuted");

    const proposal = await governance.getProposal(proposalId);
    expect(proposal.status).to.equal(2n);
    expect(proposal.executedAt).to.be.gt(proposal.approvedAt);
  });
});
