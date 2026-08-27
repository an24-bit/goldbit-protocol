const { expect } = require("chai");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const {
  deployV2Stack,
  activateGlobalPause,
  resumeGlobalOperations,
} = require("./helpers/deploy");
const { transferModuleOwnershipToExecutor } = require("../helpers/deployGovernanceStack");

/**
 * FLOW 5: GovernanceV2
 */
describe("Integration V2 FLOW 5: GovernanceV2", function () {
  const TITLE = "Protocol parameter update";
  const DESCRIPTION = "Adjust oracle heartbeat configuration";

  let governance;
  let emergencyController;
  let noopAction;
  let owner;
  let oracle;
  let allocation;
  let treasury;
  let rules;
  let governanceExecutor;

  beforeEach(async function () {
    ({
      governance,
      emergencyController,
      governanceNoopAction: noopAction,
      owner,
      oracle,
      allocation,
      treasury,
      rules,
      governanceExecutor,
    } = await deployV2Stack());
    await transferModuleOwnershipToExecutor(
      [oracle, allocation, treasury, rules],
      governanceExecutor,
      owner
    );
  });

  it("executes full proposal lifecycle with timelock", async function () {
    await expect(governance.createProposal(TITLE, DESCRIPTION)).to.emit(
      governance,
      "ProposalCreated"
    );

    const proposalId = 1n;
    const actions = [noopAction];
    await expect(governance.approveProposal(proposalId, actions)).to.emit(
      governance,
      "ProposalApproved"
    );

    const duration = await governance.timelockDuration();
    await expect(governance.executeProposal(proposalId, actions)).to.be.revertedWithCustomError(
      governance,
      "TimelockNotExpired"
    );

    await time.increase(duration + 1n);
    await expect(governance.executeProposal(proposalId, actions)).to.emit(
      governance,
      "ProposalExecuted"
    );
    expect(await governance.getProposalStatus(proposalId)).to.equal(2n);
  });

  it("blocks create, approve, and execute during pause; allows cancel", async function () {
    await governance.createProposal(TITLE, DESCRIPTION);
    await governance.approveProposal(1n, [noopAction]);

    await activateGlobalPause(emergencyController);

    await expect(governance.createProposal("Blocked", DESCRIPTION)).to.be.revertedWithCustomError(
      governance,
      "ProtocolOperationsPaused"
    );
    await expect(governance.approveProposal(2n, [noopAction])).to.be.revertedWithCustomError(
      governance,
      "ProtocolOperationsPaused"
    );

    const duration = await governance.timelockDuration();
    await time.increase(duration + 1n);
    await expect(governance.executeProposal(1n, [noopAction])).to.be.revertedWithCustomError(
      governance,
      "ProtocolOperationsPaused"
    );

    await expect(governance.cancelProposal(1n)).to.emit(governance, "ProposalCancelled");
    expect(await governance.getProposalStatus(1n)).to.equal(3n);
    expect(await governance.proposalExists(1n)).to.equal(true);
  });

  it("restores proposal creation after resume", async function () {
    await activateGlobalPause(emergencyController);
    await expect(governance.createProposal(TITLE, DESCRIPTION)).to.be.revertedWithCustomError(
      governance,
      "ProtocolOperationsPaused"
    );

    await resumeGlobalOperations(emergencyController);

    await expect(governance.createProposal(TITLE, DESCRIPTION)).to.emit(
      governance,
      "ProposalCreated"
    );
    expect(await governance.getProposal(1n)).to.not.be.undefined;
  });
});
