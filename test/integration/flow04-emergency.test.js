const { expect } = require("chai");
const { ethers } = require("hardhat");

/**
 * FLOW 4: EmergencyController → System Protection
 */
describe("Integration FLOW 4: EmergencyController protection", function () {
  let controller;

  const INCIDENT_REF = ethers.id("SYS-INCIDENT-001");
  const DESCRIPTION = "Cross-module oracle divergence — protocol pause initiated";

  beforeEach(async function () {
    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    controller = await EmergencyController.deploy();
  });

  it("runs pause → incident review → resume protection cycle", async function () {
    expect(await controller.isNormal()).to.equal(true);

    await expect(controller.activatePause(INCIDENT_REF, DESCRIPTION))
      .to.emit(controller, "EmergencyPauseActivated");
    expect(await controller.isPaused()).to.equal(true);

    const pausedStatus = await controller.getEmergencyStatus();
    expect(pausedStatus.state).to.equal(1n);
    expect(pausedStatus.incidentReference).to.equal(INCIDENT_REF);

    await expect(controller.startIncidentReview()).to.emit(controller, "IncidentReviewStarted");
    expect(await controller.isInIncidentReview()).to.equal(true);

    await expect(controller.resumeOperations()).to.emit(controller, "OperationsResumed");
    expect(await controller.isNormal()).to.equal(true);

    const resumedStatus = await controller.getEmergencyStatus();
    expect(resumedStatus.state).to.equal(0n);
    expect(resumedStatus.incidentDescription).to.equal(DESCRIPTION);
  });

  it("preserves incident audit trail after resume", async function () {
    await controller.activatePause(INCIDENT_REF, DESCRIPTION);
    await controller.startIncidentReview();
    await controller.resumeOperations();

    const status = await controller.getEmergencyStatus();
    expect(status.incidentTimestamp).to.be.gt(0n);
    expect(status.incidentReference).to.equal(INCIDENT_REF);
  });
});
