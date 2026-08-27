const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  deployV2Stack,
  activateGlobalPause,
  resumeGlobalOperations,
} = require("./helpers/deploy");

/**
 * FLOW 3: TreasuryManagerV2
 */
describe("Integration V2 FLOW 3: TreasuryManagerV2", function () {
  let treasury;
  let token;
  let owner;
  let ops;
  let dev;
  let emergencyWallet;
  let insurance;
  let growth;
  let emergencyController;

  beforeEach(async function () {
    ({
      treasury,
      token,
      owner,
      ops,
      dev,
      emergencyWallet,
      insurance,
      growth,
      emergencyController,
    } = await deployV2Stack());
  });

  it("distributes ETH and ERC20 fees by blueprint BPS", async function () {
    const ethFee = ethers.parseEther("10");
    await owner.sendTransaction({ to: await treasury.getAddress(), value: ethFee });
    await expect(treasury.distributeFees()).to.emit(treasury, "FeesDistributed");
    expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(0n);

    const erc20Fee = ethers.parseEther("50000");
    await token.transfer(await treasury.getAddress(), erc20Fee);
    await expect(treasury["distributeFees(address)"](await token.getAddress())).to.emit(
      treasury,
      "FeesDistributed"
    );

    expect(await token.balanceOf(ops.address)).to.equal(ethers.parseEther("20000"));
    expect(await token.balanceOf(emergencyWallet.address)).to.equal(ethers.parseEther("7500"));
    expect(await token.balanceOf(growth.address)).to.equal(ethers.parseEther("5000"));
  });

  it("blocks distributions during global pause but allows receive", async function () {
    await owner.sendTransaction({ to: await treasury.getAddress(), value: 10_000n });
    await activateGlobalPause(emergencyController);

    await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
      treasury,
      "ProtocolOperationsPaused"
    );

    await owner.sendTransaction({ to: await treasury.getAddress(), value: 1_000n });
    expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(11_000n);
    expect(await treasury.OPERATIONS_BPS()).to.equal(4_000n);
  });

  it("restores distributions after resume", async function () {
    await owner.sendTransaction({ to: await treasury.getAddress(), value: 10_000n });
    await activateGlobalPause(emergencyController);
    await expect(treasury.distributeFees()).to.be.revertedWithCustomError(
      treasury,
      "ProtocolOperationsPaused"
    );

    await resumeGlobalOperations(emergencyController);
    await treasury.distributeFees();
    expect(await ethers.provider.getBalance(await treasury.getAddress())).to.equal(0n);
    expect(await ethers.provider.getBalance(ops.address)).to.be.gt(0n);
  });
});
