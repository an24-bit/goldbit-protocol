const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AllocationEngine", function () {
  let engine;
  let owner;
  let stranger;

  const DEFAULT = {
    goldBps: 2500n,
    sovereignBps: 2500n,
    usdcBps: 2500n,
    cryptoBps: 1500n,
    metalsBps: 1000n,
  };

  beforeEach(async function () {
    [owner, stranger] = await ethers.getSigners();
    const AllocationEngine = await ethers.getContractFactory("AllocationEngine");
    engine = await AllocationEngine.deploy();
  });

  describe("allocation validation", function () {
    it("returns default target allocations", async function () {
      const targets = await engine.getTargetAllocations();
      expect(targets.goldBps).to.equal(DEFAULT.goldBps);
      expect(targets.sovereignBps).to.equal(DEFAULT.sovereignBps);
      expect(targets.usdcBps).to.equal(DEFAULT.usdcBps);
      expect(targets.cryptoBps).to.equal(DEFAULT.cryptoBps);
      expect(targets.metalsBps).to.equal(DEFAULT.metalsBps);
    });

    it("validateAllocationModel returns true for defaults", async function () {
      expect(await engine.validateAllocationModel()).to.equal(true);
      expect(await engine.getTotalAllocation()).to.equal(10_000n);
    });

    it("rejects invalid allocation on update", async function () {
      const invalid = { ...DEFAULT, goldBps: 0n };
      await expect(engine.updateAllocation(invalid)).to.be.revertedWithCustomError(
        engine,
        "ZeroAllocation"
      );
    });

    it("rejects allocation total above 10000", async function () {
      const invalid = { ...DEFAULT, goldBps: 3000n };
      await expect(engine.updateAllocation(invalid)).to.be.revertedWithCustomError(
        engine,
        "AllocationTotalAboveMaximum"
      );
    });

    it("rejects allocation total below 10000", async function () {
      const invalid = { goldBps: 1000n, sovereignBps: 1000n, usdcBps: 1000n, cryptoBps: 1000n, metalsBps: 1000n };
      await expect(engine.updateAllocation(invalid)).to.be.revertedWithCustomError(
        engine,
        "AllocationTotalBelowMaximum"
      );
    });
  });

  describe("rebalance plan generation", function () {
    it("generates signed deltas from target minus current", async function () {
      const current = {
        goldBps: 3000n,
        sovereignBps: 2500n,
        usdcBps: 2000n,
        cryptoBps: 1500n,
        metalsBps: 1000n,
      };

      const tx = await engine.generateRebalancePlan(current);
      await expect(tx).to.emit(engine, "RebalancePlanGenerated");

      const plan = await engine.generateRebalancePlan.staticCall(current);
      expect(plan.goldDeltaBps).to.equal(-500n);
      expect(plan.usdcDeltaBps).to.equal(500n);
      expect(plan.cryptoDeltaBps).to.equal(0n);
    });

    it("reverts when current allocation total is invalid", async function () {
      const current = {
        goldBps: 5000n,
        sovereignBps: 5000n,
        usdcBps: 5000n,
        cryptoBps: 0n,
        metalsBps: 0n,
      };

      await expect(engine.generateRebalancePlan(current)).to.be.revertedWithCustomError(
        engine,
        "AllocationTotalAboveMaximum"
      );
    });
  });

  describe("invalid allocation rejection", function () {
    it("reverts updateAllocation from non-owner", async function () {
      await expect(
        engine.connect(stranger).updateAllocation(DEFAULT)
      ).to.be.revertedWithCustomError(engine, "OwnableUnauthorizedAccount");
    });
  });
});
