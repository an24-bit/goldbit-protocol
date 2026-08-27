const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployLiquidityStack } = require("./helpers/deploy");

describe("Liquidity V1 — client cash-out path", function () {
  const SHARES = ethers.parseEther("100");
  const NAV = ethers.parseEther("1.05");

  async function fundClientPosition(stack) {
    const { custodian, navPublisher, client, ledger, usdc, redemption } = stack;
    await ledger.connect(custodian).mintShares(client.address, SHARES);
    await ledger.connect(navPublisher).updateNavPerShare(NAV);
    return stack;
  }

  it("mints client units after custodian deposit path and values redemption at published NAV", async function () {
    const stack = await deployLiquidityStack();
    await fundClientPosition(stack);

    const expectedValue = await stack.ledger.valueWeiForShares(SHARES);
    expect(expectedValue).to.equal((SHARES * NAV) / ethers.parseEther("1"));
  });

  it("pays instant leg from USDC buffer and queues standard leg for settlement operator", async function () {
    const stack = await fundClientPosition(await deployLiquidityStack());
    const { client, redemption, settlementOperator, usdc, ledger } = stack;

    const gross = await ledger.valueWeiForShares(SHARES);
    const instantCap = (gross * 2500n) / 10000n;

    await usdc.mint(await redemption.getAddress(), instantCap);

    const before = await usdc.balanceOf(client.address);
    await expect(redemption.connect(client).requestRedemption(SHARES)).to.emit(
      redemption,
      "RedemptionRequested"
    );

    expect(await usdc.balanceOf(client.address) - before).to.equal(instantCap);
    expect(await ledger.shareBalance(client.address)).to.equal(SHARES);

    const request = await redemption.getRedemptionRequest(0);
    expect(request.status).to.equal(1n);

    const remainder = gross - instantCap;
    await usdc.mint(await redemption.getAddress(), remainder);
    await redemption.connect(settlementOperator).fulfillStandardRedemption(0, remainder);

    expect(await ledger.shareBalance(client.address)).to.equal(0n);
    expect(await usdc.balanceOf(client.address) - before).to.equal(gross);
  });

  it("completes same-day full exit when buffer and settlement cover entire NAV", async function () {
    const stack = await fundClientPosition(await deployLiquidityStack());
    const { client, redemption, settlementOperator, usdc, ledger } = stack;

    const gross = await ledger.valueWeiForShares(SHARES);
    const instantCap = (gross * 2500n) / 10000n;
    const remainder = gross - instantCap;

    await usdc.mint(await redemption.getAddress(), gross);
    const before = await usdc.balanceOf(client.address);

    await redemption.connect(client).requestRedemption(SHARES);
    await redemption.connect(settlementOperator).fulfillStandardRedemption(0, remainder);

    expect(await ledger.shareBalance(client.address)).to.equal(0n);
    expect(await usdc.balanceOf(client.address) - before).to.equal(gross);

    const request = await redemption.getRedemptionRequest(0);
    expect(request.status).to.equal(2n);
  });

  it("blocks new redemption requests during global pause but allows fulfilment of queued requests", async function () {
    const stack = await fundClientPosition(await deployLiquidityStack());
    const { client, redemption, settlementOperator, emergencyController, usdc, ledger } = stack;

    const gross = await ledger.valueWeiForShares(SHARES);
    const instantCap = (gross * 2500n) / 10000n;
    const remainder = gross - instantCap;

    await usdc.mint(await redemption.getAddress(), gross);
    await redemption.connect(client).requestRedemption(SHARES);

    await emergencyController.activatePause(ethers.id("PAUSE"), "liquidity drill");

    const other = (await ethers.getSigners())[6];
    await ledger.connect(stack.custodian).mintShares(other.address, SHARES);

    await expect(redemption.connect(other).requestRedemption(SHARES)).to.be.revertedWithCustomError(
      redemption,
      "ProtocolOperationsPaused"
    );

    await redemption.connect(settlementOperator).fulfillStandardRedemption(0, remainder);
    expect(await ledger.shareBalance(client.address)).to.equal(0n);
  });

  it("blocks a second redemption while shares are encumbered and prevents buffer drain on cancel", async function () {
    const stack = await fundClientPosition(await deployLiquidityStack());
    const { owner, client, redemption, usdc, ledger } = stack;

    const gross = await ledger.valueWeiForShares(SHARES);
    const instantCap = (gross * 2500n) / 10000n;

    await usdc.mint(await redemption.getAddress(), instantCap * 3n);

    await redemption.connect(client).requestRedemption(SHARES);

    await expect(redemption.connect(client).requestRedemption(SHARES)).to.be.revertedWithCustomError(
      redemption,
      "ActiveRedemptionExists"
    );

    await redemption.connect(owner).cancelRedemption(0);

    expect(await ledger.shareBalance(client.address)).to.equal(0n);
    expect(await usdc.balanceOf(client.address)).to.equal(instantCap);

    await expect(redemption.connect(client).requestRedemption(SHARES)).to.be.revertedWithCustomError(
      redemption,
      "InsufficientShareBalance"
    );
  });
});
