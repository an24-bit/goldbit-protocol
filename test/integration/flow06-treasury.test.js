const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployTreasury } = require("./helpers/deploy");

/**
 * FLOW 6: TreasuryManager fee collection and routing
 */
describe("Integration FLOW 6: TreasuryManager", function () {
  let treasury;
  let token;
  let owner;
  let ops;
  let dev;
  let emergency;
  let insurance;
  let growth;

  beforeEach(async function () {
    [owner, ops, dev, emergency, insurance, growth] = await ethers.getSigners();

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    treasury = await deployTreasury({ ops, dev, emergency, insurance, growth });
  });

  it("collects ETH fees and routes by blueprint percentages", async function () {
    const feeAmount = ethers.parseEther("10");
    const opsBefore = await ethers.provider.getBalance(ops.address);
    const devBefore = await ethers.provider.getBalance(dev.address);
    const growthBefore = await ethers.provider.getBalance(growth.address);

    await owner.sendTransaction({ to: await treasury.getAddress(), value: feeAmount });
    await expect(treasury.distributeFees()).to.emit(treasury, "FeesDistributed");

    expect(await ethers.provider.getBalance(ops.address) - opsBefore).to.equal(
      (feeAmount * 4000n) / 10000n
    );
    expect(await ethers.provider.getBalance(dev.address) - devBefore).to.equal(
      (feeAmount * 2500n) / 10000n
    );
    expect(await ethers.provider.getBalance(growth.address) - growthBefore).to.equal(
      feeAmount -
        (feeAmount * 4000n) / 10000n -
        (feeAmount * 2500n) / 10000n -
        (feeAmount * 1500n) / 10000n -
        (feeAmount * 1000n) / 10000n
    );
    expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(0n);
  });

  it("collects ERC20 fees and routes across all wallets", async function () {
    const feeAmount = ethers.parseEther("50000");
    await token.transfer(await treasury.getAddress(), feeAmount);

    await expect(treasury["distributeFees(address)"](await token.getAddress())).to.emit(
      treasury,
      "FeesDistributed"
    );

    expect(await token.balanceOf(ops.address)).to.equal(ethers.parseEther("20000"));
    expect(await token.balanceOf(dev.address)).to.equal(ethers.parseEther("12500"));
    expect(await token.balanceOf(emergency.address)).to.equal(ethers.parseEther("7500"));
    expect(await token.balanceOf(insurance.address)).to.equal(ethers.parseEther("5000"));
    expect(await token.balanceOf(growth.address)).to.equal(ethers.parseEther("5000"));
    expect(await token.balanceOf(await treasury.getAddress())).to.equal(0n);
  });

  it("validates BPS constants sum to 100%", async function () {
    const total =
      (await treasury.OPERATIONS_BPS()) +
      (await treasury.DEVELOPMENT_BPS()) +
      (await treasury.EMERGENCY_BPS()) +
      (await treasury.INSURANCE_BPS()) +
      (await treasury.GROWTH_BPS());
    expect(total).to.equal(10000n);
  });
});
