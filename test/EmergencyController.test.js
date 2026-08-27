const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EmergencyController", function () {
  let controller;
  let owner;
  let stranger;

  const INCIDENT_REF = ethers.id("INC-001");
  const DESCRIPTION = "Oracle anomaly detected";

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();
    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    controller = await EmergencyController.deploy();
  });

  describe("pause", function () {
    it("activates pause from normal state", async function () {
      await expect(controller.activatePause(INCIDENT_REF, DESCRIPTION))
        .to.emit(controller, "EmergencyPauseActivated");

      expect(await controller.isPaused()).to.equal(true);
      expect(await controller.isNormal()).to.equal(false);

      const status = await controller.getEmergencyStatus();
      expect(status.incidentReference).to.equal(INCIDENT_REF);
      expect(status.incidentDescription).to.equal(DESCRIPTION);
    });

    it("reverts duplicate pause", async function () {
      await controller.activatePause(INCIDENT_REF, DESCRIPTION);
      await expect(
        controller.activatePause(INCIDENT_REF, DESCRIPTION)
      ).to.be.revertedWithCustomError(controller, "EmergencyAlreadyPaused");
    });

    it("reverts pause with empty description", async function () {
      await expect(controller.activatePause(INCIDENT_REF, "")).to.be.revertedWithCustomError(
        controller,
        "InvalidIncidentDescription"
      );
    });
  });

  describe("incident review", function () {
    beforeEach(async function () {
      await controller.activatePause(INCIDENT_REF, DESCRIPTION);
    });

    it("starts incident review from paused state", async function () {
      await expect(controller.startIncidentReview()).to.emit(controller, "IncidentReviewStarted");

      expect(await controller.isInIncidentReview()).to.equal(true);
      expect(await controller.isPaused()).to.equal(false);
    });

    it("reverts incident review from normal state", async function () {
      const EmergencyController = await ethers.getContractFactory("EmergencyController");
      const fresh = await EmergencyController.deploy();

      await expect(fresh.startIncidentReview()).to.be.revertedWithCustomError(
        fresh,
        "InvalidEmergencyTransition"
      );
    });
  });

  describe("resume", function () {
    beforeEach(async function () {
      await controller.activatePause(INCIDENT_REF, DESCRIPTION);
      await controller.startIncidentReview();
    });

    it("resumes operations to normal state", async function () {
      await expect(controller.resumeOperations()).to.emit(controller, "OperationsResumed");

      expect(await controller.isNormal()).to.equal(true);
      expect(await controller.isInIncidentReview()).to.equal(false);
    });

    it("reverts resume from paused without review", async function () {
      const EmergencyController = await ethers.getContractFactory("EmergencyController");
      const fresh = await EmergencyController.deploy();
      await fresh.activatePause(INCIDENT_REF, DESCRIPTION);

      await expect(fresh.resumeOperations()).to.be.revertedWithCustomError(
        fresh,
        "InvalidEmergencyTransition"
      );
    });
  });

  describe("invalid transitions", function () {
    it("reverts pause from non-owner", async function () {
      await expect(
        controller.connect(stranger).activatePause(INCIDENT_REF, DESCRIPTION)
      ).to.be.revertedWithCustomError(controller, "OwnableUnauthorizedAccount");
    });
  });
});
