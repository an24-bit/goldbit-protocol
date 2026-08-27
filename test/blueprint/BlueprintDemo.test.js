const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployBlueprintStack } = require("./helpers/deployBlueprintStack");

/**
 * Blueprint §5.5 — fee routing + £10k Scenario A/B fee legs.
 */
describe("Blueprint 10/10 demo — £10k fee scenarios", function () {
  const TEN_K = ethers.parseEther("10000");
  const DEPOSIT_FEE = (TEN_K * 50n) / 10000n;
  const NET = TEN_K - DEPOSIT_FEE;
  const WITHDRAW_FEE = (NET * 50n) / 10000n;

  it("Scenario A deposit + Scenario B withdrawal fees with treasury split", async function () {
    const { client, ops, dev, emergencyWallet, insurance, growth, treasury, feeCollector, stablecoin, stub } =
      await deployBlueprintStack();

    await stablecoin.mint(client.address, TEN_K * 2n);
    await stablecoin.connect(client).approve(await feeCollector.getAddress(), TEN_K * 2n);

    await stub.connect(client).deposit(TEN_K);
    expect(await stub.unitBalance(client.address)).to.equal(NET);
    expect(await stablecoin.balanceOf(await treasury.getAddress())).to.equal(DEPOSIT_FEE);

    await treasury["distributeFees(address)"](await stablecoin.getAddress());

    const splitTotal =
      (await stablecoin.balanceOf(ops.address)) +
      (await stablecoin.balanceOf(dev.address)) +
      (await stablecoin.balanceOf(emergencyWallet.address)) +
      (await stablecoin.balanceOf(insurance.address)) +
      (await stablecoin.balanceOf(growth.address));
    expect(splitTotal).to.equal(DEPOSIT_FEE);
    expect(await stablecoin.balanceOf(ops.address)).to.equal((DEPOSIT_FEE * 4000n) / 10000n);

    const walletBefore = await stablecoin.balanceOf(client.address);
    await stub.connect(client).withdraw(NET);

    expect(await stablecoin.balanceOf(await treasury.getAddress())).to.equal(WITHDRAW_FEE);
    expect(await stablecoin.balanceOf(client.address) - walletBefore).to.equal(NET - WITHDRAW_FEE);

    const totalPlatformFees = DEPOSIT_FEE + WITHDRAW_FEE;
    expect(DEPOSIT_FEE).to.equal(ethers.parseEther("50"));
    expect(WITHDRAW_FEE).to.equal(ethers.parseEther("49.75"));
    expect(totalPlatformFees).to.equal(ethers.parseEther("99.75"));
  });
});
