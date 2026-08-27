const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TreasuryManager", function () {
  let treasury;
  let token;
  let owner;
  let ops;
  let dev;
  let emergency;
  let insurance;
  let growth;
  let stranger;

  const BPS = 10_000n;

  beforeEach(async function () {
    [owner, ops, dev, emergency, insurance, growth, stranger] = await ethers.getSigners();

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    const TreasuryManager = await ethers.getContractFactory("TreasuryManager");
    treasury = await TreasuryManager.deploy(
      ops.address,
      dev.address,
      emergency.address,
      insurance.address,
      growth.address
    );
  });

  describe("percentage validation", function () {
    it("stores correct BPS constants totaling 10000", async function () {
      const total =
        (await treasury.OPERATIONS_BPS()) +
        (await treasury.DEVELOPMENT_BPS()) +
        (await treasury.EMERGENCY_BPS()) +
        (await treasury.INSURANCE_BPS()) +
        (await treasury.GROWTH_BPS());
      expect(total).to.equal(BPS);
    });
  });

  describe("fee routing", function () {
    it("distributes ETH by BPS with remainder to growth", async function () {
      const amount = 10_000n;
      const opsBefore = await ethers.provider.getBalance(ops.address);
      const devBefore = await ethers.provider.getBalance(dev.address);
      const emergencyBefore = await ethers.provider.getBalance(emergency.address);
      const insuranceBefore = await ethers.provider.getBalance(insurance.address);
      const growthBefore = await ethers.provider.getBalance(growth.address);

      await owner.sendTransaction({ to: await treasury.getAddress(), value: amount });
      await treasury.distributeFees();

      expect(await ethers.provider.getBalance(ops.address) - opsBefore).to.equal(4_000n);
      expect(await ethers.provider.getBalance(dev.address) - devBefore).to.equal(2_500n);
      expect(await ethers.provider.getBalance(emergency.address) - emergencyBefore).to.equal(1_500n);
      expect(await ethers.provider.getBalance(insurance.address) - insuranceBefore).to.equal(1_000n);
      expect(await ethers.provider.getBalance(growth.address) - growthBefore).to.equal(1_000n);
      expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(0n);
    });

    it("distributes ERC20 fees across wallets", async function () {
      const amount = ethers.parseEther("10000");
      await token.transfer(await treasury.getAddress(), amount);

      await treasury["distributeFees(address)"](await token.getAddress());

      expect(await token.balanceOf(ops.address)).to.equal(ethers.parseEther("4000"));
      expect(await token.balanceOf(growth.address)).to.equal(ethers.parseEther("1000"));
    });

    it("reverts distributeFees when balance is zero", async function () {
      await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
        treasury,
        "ZeroBalance"
      );
    });
  });

  describe("unauthorized access", function () {
    it("reverts when non-owner updates operations wallet", async function () {
      await expect(
        treasury.connect(stranger).setOperationsWallet(stranger.address)
      ).to.be.revertedWithCustomError(treasury, "OwnableUnauthorizedAccount");
    });

    it("reverts setOperationsWallet with zero address", async function () {
      await expect(
        treasury.setOperationsWallet(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(treasury, "ZeroAddress");
    });
  });
});
