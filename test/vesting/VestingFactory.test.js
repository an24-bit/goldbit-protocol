const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");
const { deployVestingStack } = require("../blueprint/helpers/deployBlueprintStack");

describe("VestingFactory", function () {
  const GRANT = ethers.parseEther("100000");
  const CLIFF = 365n * 24n * 60n * 60n;
  const DURATION = 4n * 365n * 24n * 60n * 60n;

  it("creates a funded vault with cliff + linear schedule", async function () {
    const { owner, beneficiary, token, factory } = await deployVestingStack();

    await token.transfer(owner.address, GRANT);
    await token.approve(await factory.getAddress(), GRANT);

    const tx = await factory.createGrant(beneficiary.address, GRANT, 0);
    const receipt = await tx.wait();
    const event = receipt.logs.find((l) => l.fragment && l.fragment.name === "GrantCreated");
    const vault = event.args.vault;

    expect(await token.balanceOf(vault)).to.equal(GRANT);
    expect(await factory.totalGranted()).to.equal(GRANT);

    const vaultContract = await ethers.getContractAt("GoldbitGrantVestingVault", vault);
    expect(await vaultContract.start()).to.equal(BigInt(await time.latest()) + CLIFF);
    expect(await vaultContract.duration()).to.equal(DURATION);
    expect(await vaultContract["releasable(address)"](await token.getAddress())).to.equal(0n);
  });

  it("allows beneficiary to claim after cliff + partial vest", async function () {
    const { owner, beneficiary, token, factory } = await deployVestingStack();

    await token.transfer(owner.address, GRANT);
    await token.approve(await factory.getAddress(), GRANT);
    const tx = await factory.createGrant(beneficiary.address, GRANT, 1);
    const vault = (await tx.wait()).logs.find((l) => l.fragment?.name === "GrantCreated").args.vault;
    const vaultContract = await ethers.getContractAt("GoldbitGrantVestingVault", vault);

    const start = await vaultContract.start();
    await time.increaseTo(start + DURATION / 4n);

    const releasable = await vaultContract["releasable(address)"](await token.getAddress());
    expect(releasable).to.be.gt(0n);

    await vaultContract.connect(beneficiary)["release(address)"](await token.getAddress());
    const balance = await token.balanceOf(beneficiary.address);
    expect(balance).to.be.gt(0n);
    expect(balance).to.be.closeTo(GRANT / 4n, ethers.parseEther("1"));
  });

  it("rejects grants exceeding 3.5M growth cap", async function () {
    const { owner, beneficiary, token, factory } = await deployVestingStack();

    const cap = ethers.parseEther("3500000");
    await token.transfer(owner.address, cap);
    await token.approve(await factory.getAddress(), cap);
    await factory.createGrant(beneficiary.address, cap, 2);

    await token.transfer(owner.address, 1n);
    await token.approve(await factory.getAddress(), 1n);
    await expect(factory.createGrant(beneficiary.address, 1n, 2)).to.be.revertedWithCustomError(
      factory,
      "GrantCapExceeded"
    );
  });
});
