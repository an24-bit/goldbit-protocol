const { expect } = require("chai");
const { ethers } = require("hardhat");

const INCIDENT_REF = ethers.id("TREASURY-INC-001");
const INCIDENT_DESC = "Treasury incident";

describe("TreasuryManagerV2", function () {
  let treasury;
  let emergencyController;
  let token;
  let owner;
  let ops;
  let dev;
  let emergencyWallet;
  let insurance;
  let growth;
  let stranger;

  const BPS = 10_000n;

  beforeEach(async function () {
    [owner, ops, dev, emergencyWallet, insurance, growth, stranger] = await ethers.getSigners();

    const EmergencyController = await ethers.getContractFactory("EmergencyController");
    emergencyController = await EmergencyController.deploy();

    const GoldbitToken = await ethers.getContractFactory("GoldbitToken");
    token = await GoldbitToken.deploy();

    const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
    treasury = await TreasuryManagerV2.deploy(
      ops.address,
      dev.address,
      emergencyWallet.address,
      insurance.address,
      growth.address,
      await emergencyController.getAddress()
    );
  });

  async function setGlobalPaused() {
    await emergencyController.activatePause(INCIDENT_REF, INCIDENT_DESC);
  }

  async function setGlobalIncidentReview() {
    await setGlobalPaused();
    await emergencyController.startIncidentReview();
  }

  describe("constructor and emergency link", function () {
    it("reverts zero emergency address", async function () {
      const TreasuryManagerV2 = await ethers.getContractFactory("TreasuryManagerV2");
      await expect(
        TreasuryManagerV2.deploy(
          ops.address,
          dev.address,
          emergencyWallet.address,
          insurance.address,
          growth.address,
          ethers.ZeroAddress
        )
      ).to.be.revertedWithCustomError(TreasuryManagerV2, "EmergencyControllerZeroAddress");
    });

    it("stores immutable emergency reference", async function () {
      expect(await treasury.emergencyController()).to.equal(
        await emergencyController.getAddress()
      );
    });
  });

  describe("NORMAL state", function () {
    it("distributes ETH by BPS with remainder to growth", async function () {
      const amount = 10_000n;
      const opsBefore = await ethers.provider.getBalance(ops.address);
      const devBefore = await ethers.provider.getBalance(dev.address);
      const emergencyBefore = await ethers.provider.getBalance(emergencyWallet.address);
      const insuranceBefore = await ethers.provider.getBalance(insurance.address);
      const growthBefore = await ethers.provider.getBalance(growth.address);

      await owner.sendTransaction({ to: await treasury.getAddress(), value: amount });
      await treasury.distributeFees();

      expect(await ethers.provider.getBalance(ops.address) - opsBefore).to.equal(4_000n);
      expect(await ethers.provider.getBalance(dev.address) - devBefore).to.equal(2_500n);
      expect(await ethers.provider.getBalance(emergencyWallet.address) - emergencyBefore).to.equal(
        1_500n
      );
      expect(await ethers.provider.getBalance(insurance.address) - insuranceBefore).to.equal(
        1_000n
      );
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

    it("updates routing wallets", async function () {
      await expect(treasury.setOperationsWallet(stranger.address))
        .to.emit(treasury, "WalletUpdated")
        .withArgs(0, ops.address, stranger.address);
      expect(await treasury.operationsWallet()).to.equal(stranger.address);
    });
  });

  describe("PAUSED state", function () {
    beforeEach(async function () {
      await setGlobalPaused();
    });

    it("reverts ETH and ERC20 distributions with ProtocolOperationsPaused", async function () {
      await owner.sendTransaction({ to: await treasury.getAddress(), value: 10_000n });
      await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );

      const amount = ethers.parseEther("100");
      await token.transfer(await treasury.getAddress(), amount);
      await expect(
        treasury["distributeFees(address)"](await token.getAddress())
      ).to.be.revertedWithCustomError(treasury, "ProtocolOperationsPaused");
    });

    it("reverts wallet updates with ProtocolOperationsPaused", async function () {
      await expect(treasury.setOperationsWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
      await expect(treasury.setDevelopmentWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
      await expect(treasury.setEmergencyWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
      await expect(treasury.setInsuranceWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
      await expect(treasury.setGrowthWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
    });

    it("allows receive and getter views during global pause", async function () {
      await owner.sendTransaction({ to: await treasury.getAddress(), value: 5_000n });
      expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(5_000n);

      const total =
        (await treasury.OPERATIONS_BPS()) +
        (await treasury.DEVELOPMENT_BPS()) +
        (await treasury.EMERGENCY_BPS()) +
        (await treasury.INSURANCE_BPS()) +
        (await treasury.GROWTH_BPS());
      expect(total).to.equal(BPS);
      expect(await treasury.operationsWallet()).to.equal(ops.address);
      expect(await treasury.growthWallet()).to.equal(growth.address);
    });

    it("owner cannot bypass pause on wallet updates", async function () {
      await expect(treasury.setOperationsWallet(stranger.address)).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
    });
  });

  describe("INCIDENT_REVIEW state", function () {
    beforeEach(async function () {
      await setGlobalIncidentReview();
    });

    it("reverts distributions with ProtocolOperationsPaused", async function () {
      await owner.sendTransaction({ to: await treasury.getAddress(), value: 1_000n });
      await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );
    });

    it("allows getter views during incident review", async function () {
      expect(await treasury.developmentWallet()).to.equal(dev.address);
      expect(await treasury.emergencyWallet()).to.equal(emergencyWallet.address);
      expect(await treasury.INSURANCE_BPS()).to.equal(1_000n);
    });
  });

  describe("Resume", function () {
    it("restores distributions after resumeOperations", async function () {
      const amount = 10_000n;
      await owner.sendTransaction({ to: await treasury.getAddress(), value: amount });

      await setGlobalIncidentReview();
      await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
        treasury,
        "ProtocolOperationsPaused"
      );

      await emergencyController.resumeOperations();
      expect(await emergencyController.isNormal()).to.equal(true);

      await treasury.distributeFees();
      expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(0n);
      expect(await ethers.provider.getBalance(ops.address)).to.be.gt(0n);
    });
  });
});
