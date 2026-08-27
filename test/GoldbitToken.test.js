const { expect } = require("chai");
const { ethers } = require("hardhat");
const { MAX_SUPPLY } = require("./helpers/constants");

describe("GoldbitToken", function () {
  let token;
  let owner;
  let user;

  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();
    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();
  });

  describe("deployment", function () {
    it("sets name and symbol", async function () {
      expect(await token.name()).to.equal("Goldbit");
      expect(await token.symbol()).to.equal("GBIT");
    });

    it("mints max supply to deployer", async function () {
      expect(await token.totalSupply()).to.equal(MAX_SUPPLY);
      expect(await token.balanceOf(owner.address)).to.equal(MAX_SUPPLY);
    });
  });

  describe("supply", function () {
    it("exposes MAX_SUPPLY constant", async function () {
      expect(await token.MAX_SUPPLY()).to.equal(MAX_SUPPLY);
    });

    it("does not increase supply on transfer", async function () {
      await token.transfer(user.address, ethers.parseEther("100"));
      expect(await token.totalSupply()).to.equal(MAX_SUPPLY);
    });
  });

  describe("transfers", function () {
    it("transfers tokens between accounts", async function () {
      const amount = ethers.parseEther("1000");
      await token.transfer(user.address, amount);
      expect(await token.balanceOf(user.address)).to.equal(amount);
    });

    it("reverts when balance insufficient", async function () {
      await expect(
        token.connect(user).transfer(owner.address, 1n)
      ).to.be.reverted;
    });
  });

  describe("burns", function () {
    it("burns tokens and reduces supply", async function () {
      const amount = ethers.parseEther("500");
      await token.burn(amount);
      expect(await token.totalSupply()).to.equal(MAX_SUPPLY - amount);
      expect(await token.balanceOf(owner.address)).to.equal(MAX_SUPPLY - amount);
    });

    it("reverts burn exceeding balance", async function () {
      await expect(token.connect(user).burn(1n)).to.be.reverted;
    });
  });
});
