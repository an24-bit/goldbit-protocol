const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployBlueprintStack } = require("../blueprint/helpers/deployBlueprintStack");

describe("ClientPoolLedgerStub", function () {
  const DEPOSIT = ethers.parseEther("10000");
  const FEE = (DEPOSIT * 50n) / 10000n;
  const NET = DEPOSIT - FEE;
  const WITHDRAW_FEE = (NET * 50n) / 10000n;

  async function setup() {
    const stack = await deployBlueprintStack();
    const { client, feeCollector, stablecoin } = stack;
    await stablecoin.mint(client.address, DEPOSIT * 2n);
    await stablecoin.connect(client).approve(await feeCollector.getAddress(), DEPOSIT * 2n);
    return stack;
  }

  it("credits net units after deposit fee", async function () {
    const { client, stub, stablecoin } = await setup();
    await stub.connect(client).deposit(DEPOSIT);
    expect(await stub.unitBalance(client.address)).to.equal(NET);
    expect(await stablecoin.balanceOf(await stub.getAddress())).to.equal(NET);
  });

  it("pays net withdrawal after 50 BPS fee", async function () {
    const { client, stub, stablecoin, treasury } = await setup();
    await stub.connect(client).deposit(DEPOSIT);

    const before = await stablecoin.balanceOf(client.address);
    await stub.connect(client).withdraw(NET);

    expect(await stub.unitBalance(client.address)).to.equal(0n);
    expect(await stablecoin.balanceOf(client.address) - before).to.equal(NET - WITHDRAW_FEE);
    expect(await stablecoin.balanceOf(await treasury.getAddress())).to.equal(FEE + WITHDRAW_FEE);
  });
});
