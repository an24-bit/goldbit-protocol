const { expect } = require("chai");
const { ethers } = require("hardhat");

const INCIDENT_REF = ethers.id("ALLOC-INC-001");
const INCIDENT_DESC = "Allocation incident";

describe("AllocationEngineV2", function () {
  let engine;
  let emergencyController;
  let owner;
  let stranger;

  const DEFAULT = {
    goldBps: 2500n,
    sovereignBps: 2500n,
    usdcBps: 2500n,
    cryptoBps: 1500n,
    metalsBps: 1000n,
  };

  const UPDATED = {
    goldBps: 2400n,
    sovereignBps: 2400n,
    usdcBps: 2600n,
    cryptoBps: 1500n,
    metalsBps: 1100n,
  };

  const CURRENT = {
    goldBps: 3000n,
    sovereignBps: 2500n,
    usdcBps: 2000n,
    cryptoBps: 1500n,
    metalsBps: 1000n,
  };

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergencyController = await EmergencyController.deploy();

    const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
    engine = await AllocationEngineV2.deploy(await emergencyController.getAddress());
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
      const AllocationEngineV2 = await ethers.getContractFactory("AllocationEngineV2");
      await expect(AllocationEngineV2.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        AllocationEngineV2,
        "EmergencyControllerZeroAddress"
      );
    });

    it("stores immutable emergency reference", async function () {
      expect(await engine.emergencyController()).to.equal(
        await emergencyController.getAddress()
      );
    });
  });

  describe("NORMAL state", function () {
    it("validates default allocation model", async function () {
      expect(await engine.validateAllocationModel()).to.equal(true);
      expect(await engine.getTotalAllocation()).to.equal(10_000n);
      expect(await engine.isValidAllocationConfig(DEFAULT)).to.equal(true);
      expect(await engine.sumAllocationBps(DEFAULT)).to.equal(10_000n);
    });

    it("updates allocation", async function () {
      await expect(engine.updateAllocation(UPDATED))
        .to.emit(engine, "AllocationUpdated");

      const targets = await engine.getTargetAllocations();
      expect(targets.usdcBps).to.equal(UPDATED.usdcBps);
    });

    it("generates rebalance plan", async function () {
      const tx = await engine.generateRebalancePlan(CURRENT);
      await expect(tx).to.emit(engine, "RebalancePlanGenerated");

      const plan = await engine.generateRebalancePlan.staticCall(CURRENT);
      expect(plan.goldDeltaBps).to.equal(-500n);
      expect(plan.usdcDeltaBps).to.equal(500n);
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await setGlobalPaused();
    });

    it("reverts updateAllocation with ProtocolOperationsPaused", async function () {
      await expect(engine.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );
    });

    it("reverts generateRebalancePlan with ProtocolOperationsPaused", async function () {
      await expect(engine.generateRebalancePlan(CURRENT)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );
    });

    it("allows views during global pause", async function () {
      expect(await engine.validateAllocationModel()).to.equal(true);
      expect(await engine.getTargetAllocations()).to.not.be.undefined;
      expect(await engine.getTotalAllocation()).to.equal(10_000n);
      expect(await engine.isValidAllocationConfig(DEFAULT)).to.equal(true);
      expect(await engine.sumAllocationBps(DEFAULT)).to.equal(10_000n);
    });

    it("owner cannot bypass pause on updateAllocation", async function () {
      await expect(engine.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await setGlobalIncidentReview();
    });

    it("reverts protected functions with ProtocolOperationsPaused", async function () {
      await expect(engine.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );
      await expect(engine.generateRebalancePlan(CURRENT)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );
    });

    it("allows views during incident review", async function () {
      const targets = await engine.getTargetAllocations();
      expect(targets.goldBps).to.equal(DEFAULT.goldBps);
      expect(await engine.validateAllocationModel()).to.equal(true);
    });
  });

  describe("Resume", function () {
    it("restores allocation updates after resumeOperations", async function () {
      await setGlobalIncidentReview();
      await expect(engine.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
        engine,
        "ProtocolOperationsPaused"
      );

      await emergencyController.resumeOperations();
      expect(await emergencyController.isNormal()).to.equal(true);

      await expect(engine.updateAllocation(UPDATED)).to.emit(engine, "AllocationUpdated");
      expect((await engine.getTargetAllocations()).usdcBps).to.equal(UPDATED.usdcBps);
    });
  });
});
