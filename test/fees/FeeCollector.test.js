const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployBlueprintStack } = require("../blueprint/helpers/deployBlueprintStack");

describe("FeeCollector", function () {
  const GROSS = ethers.parseEther("10000");
  const FEE = (GROSS * 50n) / 10000n;
  const NET = GROSS - FEE;

  it("calculates 50 BPS fee correctly", async function () {
    const { feeCollector } = await deployBlueprintStack();
    expect(await feeCollector.calculateFee(GROSS)).to.deep.equal([FEE, NET]);
  });

  it("routes deposit fee to TreasuryManagerV2", async function () {
    const { client, treasury, feeCollector, stablecoin } = await deployBlueprintStack();

    await stablecoin.mint(client.address, GROSS);
    await stablecoin.connect(client).approve(await feeCollector.getAddress(), GROSS);

    await expect(
      feeCollector.collectAndRoute(
        await stablecoin.getAddress(),
        client.address,
        GROSS,
        client.address,
        0
      )
    )
      .to.emit(feeCollector, "FeeCollected")
      .withArgs(client.address, await stablecoin.getAddress(), 0, GROSS, FEE, NET);

    expect(await stablecoin.balanceOf(await treasury.getAddress())).to.equal(FEE);
    expect(await stablecoin.balanceOf(client.address)).to.equal(NET);
  });

  it("blocks collection during global pause", async function () {
    const { client, feeCollector, stablecoin, emergencyController } = await deployBlueprintStack();

    await stablecoin.mint(client.address, GROSS);
    await stablecoin.connect(client).approve(await feeCollector.getAddress(), GROSS);
    await emergencyController.activatePause(ethers.id("PAUSE"), "fee test");

    await expect(
      feeCollector.collectAndRoute(
        await stablecoin.getAddress(),
        client.address,
        GROSS,
        client.address,
        0
      )
    ).to.be.revertedWithCustomError(feeCollector, "ProtocolOperationsPaused");
  });
});
