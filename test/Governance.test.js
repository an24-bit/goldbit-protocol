const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Governance", function () {
  let governance;
  let owner;
  let stranger;

  const TITLE = "Update Oracle Heartbeat";
  const DESCRIPTION = "Increase heartbeat to 7200 seconds";

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();
    const Governance = await ethers.getContractFactory("Governance");
    governance = await Governance.deploy();
  });

  describe("proposal creation", function () {
    it("creates proposal in PROPOSED status", async function () {
      await expect(governance.createProposal(TITLE, DESCRIPTION)).to.emit(
        governance,
        "ProposalCreated"
      );

      const proposal = await governance.getProposal(1n);
      expect(proposal.title).to.equal(TITLE);
      expect(proposal.status).to.equal(0n);
      expect(proposal.proposer).to.equal(owner.address);
    });

    it("reverts empty title", async function () {
      await expect(governance.createProposal("", DESCRIPTION)).to.be.revertedWithCustomError(
        governance,
        "InvalidProposalTitle"
      );
    });
  });

  describe("approval", function () {
    it("approves proposed item and sets timelock anchor", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);

      await expect(governance.approveProposal(1n))
        .to.emit(governance, "ProposalApproved");

      const proposal = await governance.getProposal(1n);
      expect(proposal.status).to.equal(1n);
      expect(proposal.approvedAt).to.be.gt(0n);
      expect(await governance.isTimelockExpired(1n)).to.equal(false);
    });

    it("reverts approval from non-owner", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await expect(
        governance.connect(stranger).approveProposal(1n)
      ).to.be.revertedWithCustomError(governance, "OwnableUnauthorizedAccount");
    });
  });

  describe("timelock", function () {
    it("reverts execution before timelock expires", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n);

      await expect(governance.executeProposal(1n)).to.be.revertedWithCustomError(
        governance,
        "TimelockNotExpired"
      );
    });

    it("allows execution after timelock", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n);

      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      await expect(governance.executeProposal(1n)).to.emit(governance, "ProposalExecuted");

      const proposal = await governance.getProposal(1n);
      expect(proposal.status).to.equal(2n);
      expect(proposal.executedAt).to.be.gt(0n);
    });
  });

  describe("execution", function () {
    it("reverts double execution", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n);
      await time.increase((await governance.timelockDuration()) + 1n);
      await governance.executeProposal(1n);

      await expect(governance.executeProposal(1n)).to.be.revertedWithCustomError(
        governance,
        "ProposalAlreadyExecuted"
      );
    });
  });

  describe("cancellation", function () {
    it("cancels proposed item", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);

      await expect(governance.cancelProposal(1n)).to.emit(governance, "ProposalCancelled");

      expect(await governance.getProposalStatus(1n)).to.equal(3n);
    });

    it("reverts cancel after execution", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n);
      await time.increase((await governance.timelockDuration()) + 1n);
      await governance.executeProposal(1n);

      await expect(governance.cancelProposal(1n)).to.be.revertedWithCustomError(
        governance,
        "CannotCancelExecutedProposal"
      );
    });
  });
});
