const { expect } = require("chai");
const {
  deployV2Stack,
  activateGlobalPause,
  resumeGlobalOperations,
} = require("./helpers/deploy");

/**
 * FLOW 2: AllocationEngineV2
 */
describe("Integration V2 FLOW 2: AllocationEngineV2", function () {
  const POST_EXIT_CURRENT = {
    goldBps: 1500n,
    sovereignBps: 2000n,
    usdcBps: 4500n,
    cryptoBps: 1000n,
    metalsBps: 1000n,
  };

  const UPDATED = {
    goldBps: 2400n,
    sovereignBps: 2400n,
    usdcBps: 2600n,
    cryptoBps: 1500n,
    metalsBps: 1100n,
  };

  let allocation;
  let emergencyController;

  beforeEach(async function () {
    ({ allocation, emergencyController } = await deployV2Stack());
  });

  it("generates rebalance plan with signed deltas", async function () {
    const plan = await allocation.generateRebalancePlan.staticCall(POST_EXIT_CURRENT);
    expect(plan.usdcDeltaBps).to.equal(-2000n);
    expect(plan.goldDeltaBps).to.equal(1000n);

    await expect(allocation.generateRebalancePlan(POST_EXIT_CURRENT)).to.emit(
      allocation,
      "RebalancePlanGenerated"
    );
  });

  it("blocks updateAllocation and generateRebalancePlan during pause", async function () {
    await activateGlobalPause(emergencyController);

    await expect(allocation.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
      allocation,
      "ProtocolOperationsPaused"
    );
    await expect(allocation.generateRebalancePlan(POST_EXIT_CURRENT)).to.be.revertedWithCustomError(
      allocation,
      "ProtocolOperationsPaused"
    );

    expect(await allocation.validateAllocationModel()).to.equal(true);
    expect(await allocation.getTotalAllocation()).to.equal(10_000n);
  });

  it("restores allocation updates after resume", async function () {
    await activateGlobalPause(emergencyController);
    await expect(allocation.updateAllocation(UPDATED)).to.be.revertedWithCustomError(
      allocation,
      "ProtocolOperationsPaused"
    );

    await resumeGlobalOperations(emergencyController);

    await expect(allocation.updateAllocation(UPDATED)).to.emit(allocation, "AllocationUpdated");
    expect((await allocation.getTargetAllocations()).usdcBps).to.equal(UPDATED.usdcBps);
  });
});
