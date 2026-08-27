const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  ASSET_GOLD,
  deployOracleRulesStack,
  setFeedPrices,
  deployAllocationEngine,
} = require("./helpers/deploy");

/**
 * FLOW 2: OracleManager → RulesEngine → AllocationEngine
 */
describe("Integration FLOW 2: Oracle → Rules → Allocation", function () {
  const HWM = ethers.parseEther("10000");
  const PEAK = ethers.parseEther("10000");
  const DRAWDOWN_PRICE = ethers.parseEther("9200");

  let rules;
  let allocation;
  let primary;
  let backup;

  beforeEach(async function () {
    ({ rules, primary, backup } = await deployOracleRulesStack(PEAK, HWM));
    allocation = await deployAllocationEngine();
  });

  async function runDrawdownAndSafetyExit() {
    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);
    await rules.triggerSafetyExit(ASSET_GOLD);
  }

  it("runs drawdown event through oracle-validated rules path", async function () {
    await runDrawdownAndSafetyExit();

    const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
    expect(sleeve.currentState).to.equal(1n);
    expect(sleeve.drawdownTriggeredAt).to.be.gt(0n);
  });

  it("enters recovery monitoring after safety exit", async function () {
    await runDrawdownAndSafetyExit();

    await expect(rules.startRecoveryMonitoring(ASSET_GOLD)).to.emit(
      rules,
      "RecoveryMonitoringStarted"
    );

    const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
    expect(sleeve.currentState).to.equal(2n);
  });

  it("blocks recovery approval until engine placeholders are satisfied", async function () {
    await runDrawdownAndSafetyExit();
    await rules.startRecoveryMonitoring(ASSET_GOLD);

    expect(await rules.checkRecoveryConditions(ASSET_GOLD)).to.equal(false);
    await expect(rules.triggerRecovery(ASSET_GOLD)).to.be.revertedWithCustomError(
      rules,
      "RecoveryConditionsNotMet"
    );
  });

  it("generates rebalance plan after drawdown (USDC overweight simulation)", async function () {
    await runDrawdownAndSafetyExit();

    const postExitCurrent = {
      goldBps: 1500n,
      sovereignBps: 2000n,
      usdcBps: 4500n,
      cryptoBps: 1000n,
      metalsBps: 1000n,
    };

    const plan = await allocation.generateRebalancePlan.staticCall(postExitCurrent);
    expect(plan.usdcDeltaBps).to.equal(-2000n);
    expect(plan.goldDeltaBps).to.equal(1000n);

    await expect(allocation.generateRebalancePlan(postExitCurrent)).to.emit(
      allocation,
      "RebalancePlanGenerated"
    );
  });
});
