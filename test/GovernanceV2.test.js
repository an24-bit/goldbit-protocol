const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { deployGovernanceTestHarness } = require("./helpers/deployGovernanceStack");

const INCIDENT_REF = ethers.id("GOV-INC-001");
const INCIDENT_DESC = "Governance incident";

describe("GovernanceV2", function () {
  let governance;
  let emergencyController;
  let owner;
  let stranger;
  let noopAction;

  const TITLE = "Update Oracle Heartbeat";
  const DESCRIPTION = "Increase heartbeat to 7200 seconds";
  const NEW_TIMELOCK = 24n * 60n * 60n;

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();

    ({ governance, emergency: emergencyController, noopAction } =
      await deployGovernanceTestHarness(owner));
  });

  async function setGlobalPaused() {
    await emergencyController.activatePause(INCIDENT_REF, INCIDENT_DESC);
  }

  async function setGlobalIncidentReview() {
    await setGlobalPaused();
    await emergencyController.startIncidentReview();
  }

  describe("constructor and emergency link", function () {
    it("reverts zero emergency address", async function () {
      const GovernanceV2 = await ethers.getContractFactory("GovernanceV2");
      const executorAddr = ethers.getCreateAddress({
        from: owner.address,
        nonce: (await owner.getNonce()) + 1,
      });
      await expect(
        GovernanceV2.deploy(ethers.ZeroAddress, executorAddr)
      ).to.be.revertedWithCustomError(GovernanceV2, "EmergencyControllerZeroAddress");
    });

    it("stores immutable emergency and executor references", async function () {
      expect(await governance.emergencyController()).to.equal(
        await emergencyController.getAddress()
      );
      expect(await governance.governanceExecutor()).to.not.equal(ethers.ZeroAddress);
    });
  });

  describe("NORMAL state", function () {
    it("creates proposal", async function () {
      await expect(governance.createProposal(TITLE, DESCRIPTION)).to.emit(
        governance,
        "ProposalCreated"
      );

      const proposal = await governance.getProposal(1n);
      expect(proposal.title).to.equal(TITLE);
      expect(proposal.status).to.equal(0n);
    });

    it("approves proposal with bound actions", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      const actions = [noopAction];
      await expect(governance.approveProposal(1n, actions))
        .to.emit(governance, "ProposalApproved")
        .to.emit(governance, "ProposalActionsBound");
      expect(await governance.getProposalStatus(1n)).to.equal(1n);
      expect(await governance.getProposalActionsHash(1n)).to.not.equal(ethers.ZeroHash);
    });

    it("executes proposal after timelock", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      const actions = [noopAction];
      await governance.approveProposal(1n, actions);

      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      await expect(governance.executeProposal(1n, actions)).to.emit(governance, "ProposalExecuted");
      expect(await governance.getProposalStatus(1n)).to.equal(2n);
    });

    it("updates timelock duration", async function () {
      await expect(governance.setTimelockDuration(NEW_TIMELOCK))
        .to.emit(governance, "TimelockUpdated");
      expect(await governance.timelockDuration()).to.equal(NEW_TIMELOCK);
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await governance.approveProposal(1n, [noopAction]);
      await governance.createProposal("Second", DESCRIPTION);
      await setGlobalPaused();
    });

    it("reverts createProposal with ProtocolOperationsPaused", async function () {
      await expect(governance.createProposal("Another", DESCRIPTION)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts approveProposal with ProtocolOperationsPaused", async function () {
      await expect(governance.approveProposal(2n, [noopAction])).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts executeProposal with ProtocolOperationsPaused", async function () {
      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      await expect(governance.executeProposal(1n, [noopAction])).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts setTimelockDuration with ProtocolOperationsPaused", async function () {
      await expect(governance.setTimelockDuration(NEW_TIMELOCK)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });

    it("allows cancelProposal during global pause", async function () {
      await expect(governance.cancelProposal(1n)).to.emit(governance, "ProposalCancelled");
      expect(await governance.getProposalStatus(1n)).to.equal(3n);
    });

    it("allows views during global pause", async function () {
      expect(await governance.proposalExists(1n)).to.equal(true);
      expect(await governance.getProposal(1n)).to.not.be.undefined;
      expect(await governance.getProposalStatus(1n)).to.equal(1n);
      expect(await governance.getTimelockExpiry(1n)).to.be.gt(0n);
      expect(await governance.isTimelockExpired(1n)).to.equal(false);
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      await setGlobalIncidentReview();
    });

    it("reverts protected functions with ProtocolOperationsPaused", async function () {
      await expect(governance.approveProposal(1n, [noopAction])).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
      await expect(governance.createProposal("X", DESCRIPTION)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );
    });

    it("allows cancelProposal during incident review", async function () {
      await expect(governance.cancelProposal(1n)).to.emit(governance, "ProposalCancelled");
      expect(await governance.getProposalStatus(1n)).to.equal(3n);
    });

    it("allows views during incident review", async function () {
      const proposal = await governance.getProposal(1n);
      expect(proposal.title).to.equal(TITLE);
      expect(await governance.proposalExists(1n)).to.equal(true);
    });
  });

  describe("Resume", function () {
    it("restores full proposal flow after resumeOperations", async function () {
      await governance.createProposal(TITLE, DESCRIPTION);
      const actions = [noopAction];
      await governance.approveProposal(1n, actions);

      await setGlobalIncidentReview();
      const duration = await governance.timelockDuration();
      await time.increase(duration + 1n);

      await expect(governance.executeProposal(1n, actions)).to.be.revertedWithCustomError(
        governance,
        "ProtocolOperationsPaused"
      );

      await emergencyController.resumeOperations();
      expect(await emergencyController.isNormal()).to.equal(true);

      await expect(governance.executeProposal(1n, actions)).to.emit(governance, "ProposalExecuted");
      expect(await governance.getProposalStatus(1n)).to.equal(2n);

      await expect(governance.createProposal("Post-resume", DESCRIPTION)).to.emit(
        governance,
        "ProposalCreated"
      );
    });
  });
});
