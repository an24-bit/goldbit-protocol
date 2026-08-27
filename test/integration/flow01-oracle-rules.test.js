const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  ASSET_GOLD,
  deployOracleRulesStack,
  setFeedPrices,
} = require("./helpers/deploy");

/**
 * FLOW 1: OracleManager → RulesEngine
 * Oracle price update → drawdown detection → safety exit
 */
describe("Integration FLOW 1: OracleManager → RulesEngine", function () {
  const HWM = ethers.parseEther("10000");
  const PEAK = ethers.parseEther("10500");
  const DRAWDOWN_PRICE = ethers.parseEther("9200");

  let oracle;
  let rules;
  let primary;
  let backup;

  beforeEach(async function () {
    ({ oracle, rules, primary, backup } = await deployOracleRulesStack(HWM, HWM));
  });

  it("updates high-water mark from validated oracle price", async function () {
    await setFeedPrices(primary, backup, PEAK);

    const validated = await oracle.getValidatedPrice.staticCall(ASSET_GOLD);
    expect(validated).to.equal(PEAK);

    await rules.updateHighWaterMark(ASSET_GOLD);
    const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
    expect(sleeve.highWaterMark).to.equal(PEAK);
  });

  it("detects drawdown when oracle price breaches 7% floor", async function () {
    await setFeedPrices(primary, backup, PEAK);
    await rules.updateHighWaterMark(ASSET_GOLD);

    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);
    expect(await rules.checkDrawdown.staticCall(ASSET_GOLD)).to.equal(true);

    const floor = await rules.getDrawdownFloorPrice(PEAK);
    expect(DRAWDOWN_PRICE).to.be.lte(floor);
  });

  it("triggers safety exit after oracle-confirmed drawdown", async function () {
    await setFeedPrices(primary, backup, PEAK);
    await rules.updateHighWaterMark(ASSET_GOLD);
    await setFeedPrices(primary, backup, DRAWDOWN_PRICE);

    await expect(rules.triggerSafetyExit(ASSET_GOLD)).to.emit(rules, "SafetyExitTriggered");

    const sleeve = await rules.getSleeveRecord(ASSET_GOLD);
    expect(sleeve.currentState).to.equal(1n);
    expect(await oracle.getValidatedPrice.staticCall(ASSET_GOLD)).to.equal(DRAWDOWN_PRICE);
  });
});
