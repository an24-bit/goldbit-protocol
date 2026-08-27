const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  ASSET_GOLD,
  deployV2Stack,
  deployOracleRulesStack,
  setFeedPrices,
  activateGlobalPause,
  resumeGlobalOperations,
} = require("./helpers/deploy");

/**
 * FLOW 1: EmergencyController → OracleManagerV2 → RulesEngineV2
 */
describe("Integration V2 FLOW 1: Emergency → Oracle → Rules", function () {
  const HWM = ethers.parseEther("10000");
  const PEAK = ethers.parseEther("10500");
  const DRAWDOWN_PRICE = ethers.parseEther("9200");

  let stack;
  let oracle;
  let rules;
  let emergencyController;
  let primary;
  let backup;

  beforeEach(async function () {
    stack = await deployV2Stack();
    ({ oracle, rules, emergencyController, primary, backup } = await deployOracleRulesStack(
      HWM,
      HWM,
      stack
    ));
  });

  it("detects drawdown and triggers safety exit via validated oracle price", async function () {
    await setFeedPrices(primary, backup, PEAK);
    await rules.updateHighWaterMark(ASSET_GOLD);
    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);

    expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(true);

    await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.emit(rules, "SafetyExitTriggered");

    const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
    expect(sleeve.currentState).to.equal(1n);
    expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(DRAWDOWN_PRICE);
  });

  it("blocks rules and oracle production paths during global pause", async function () {
    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);

    await activateGlobalPause(emergencyController);

    await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.be.revertedWithCustomError(
      rules,
      "ProtocolOperationsPaused"
    );
    await expect(oracle.getValidatedPrice(ASSET_GOLD)).to.be.revertedWithCustomError(
      oracle,
      "ProtocolOperationsPaused"
    );

    expect(await rules.getSleeveRecord(ASSET_GOLD)).to.not.be.undefined;
    expect(await oracle.getOracleHealth(ASSET_GOLD)).to.not.be.undefined;
  });

  it("restores drawdown and safety exit after resumeOperations", async function () {
    await setFeedPrices(primary, backup, PEAK);
    await rules.updateHighWaterMark(ASSET_GOLD);
    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);

    await activateGlobalPause(emergencyController);
    await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.be.revertedWithCustomError(
      rules,
      "ProtocolOperationsPaused"
    );

    await resumeGlobalOperations(emergencyController);
    expect(await emergencyController.isNormal()).to.equal(true);

    await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.emit(rules, "SafetyExitTriggered");
    expect((await rules.getSleeveRecord(ASSET_GOLD)).currentState).to.equal(1n);
  });
});
