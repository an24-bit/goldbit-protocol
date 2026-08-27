const { expect } = require("chai");
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");
const { deployV2Stack, deployOracleRulesStack, setFeedPrices } = require("./integration-v2/helpers/deploy");
const { advanceForRewardAmount } = require("./helpers/rewardsTiming");

/**
 * Documents and enforces what exit / cash-out surfaces exist in the V2 stack.
 * Answers: "Can users or investors cash out through the protocol today?"
 */
describe("Exit surfaces — what can and cannot cash out", function () {
  const FORBIDDEN_FRAGMENTS = [
    "deposit",
    "withdraw",
    "redeem",
    "cashOut",
    "exitToFiat",
    "claimShares",
    "redeemShares",
    "unstake",
  ];

  const V2_CONTRACTS = [
    "AllocationEngineV2",
    "EmergencyController",
    "GoldbitToken",
    "GovernanceExecutorV2",
    "GovernanceV2",
    "OracleManagerV2",
    "RecoveryCoordinatorV2",
    "RewardsManagerV2",
    "RulesEngineV2",
    "TreasuryManagerV2",
  ];

  function contractFunctions(contractName) {
    const artifactPath = path.join(
      __dirname,
      "..",
      "artifacts",
      "contracts",
      `${contractName}.sol`,
      `${contractName}.json`
    );
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    return artifact.abi
      .filter((item) => item.type === "function")
      .map((item) => item.name);
  }

  function forbiddenHits(contractName) {
    const names = contractFunctions(contractName);
    const hits = [];
    for (const fn of names) {
      const lower = fn.toLowerCase();
      for (const fragment of FORBIDDEN_FRAGMENTS) {
        if (lower.includes(fragment.toLowerCase())) {
          hits.push(`${contractName}.${fn}`);
        }
      }
    }
    return hits;
  }

  describe("ABI boundary — no user deposit / redeem / withdraw paths", function () {
    for (const contractName of V2_CONTRACTS) {
      it(`${contractName} exposes no forbidden cash-out/deposit function names`, function () {
        const hits = forbiddenHits(contractName);
        expect(hits, `unexpected exit/deposit surface: ${hits.join(", ")}`).to.deep.equal([]);
      });
    }

    it("AssetVault is not part of the canonical V2 integration stack", async function () {
      const stack = await deployV2Stack();
      expect(stack).to.not.have.property("assetVault");
    });
  });

  describe("Runtime behaviour — safety exit is a rule signal, not a payout", function () {
    it("triggerSafetyExit changes sleeve state only (no ETH transfer from RulesEngineV2)", async function () {
      const stack = await deployV2Stack();
      const hwm = ethers.parseEther("10000");
      const drawdownPrice = ethers.parseEther("9200");
      const { rules, primary, backup } = await deployOracleRulesStack(hwm, hwm, stack);

      await setFeedPrices(primary, backup, drawdownPrice);

      const rulesAddress = await rules.getAddress();
      const balanceBefore = await ethers.provider.getBalance(rulesAddress);

      const ASSET = require("./helpers/constants").ASSET_GOLD;
      await expect(rules.triggerSafetyExit(ASSET)).to.emit(rules, "SafetyExitTriggered");

      const sleeve = await rules.getSleeveRecord(ASSET);
      expect(sleeve.currentState).to.equal(1n);

      const balanceAfter = await ethers.provider.getBalance(rulesAddress);
      expect(balanceAfter).to.equal(balanceBefore);
    });
  });

  describe("Runtime behaviour — only documented token exit paths", function () {
    it("GBIT exits via standard ERC-20 transfer (market sale is off-protocol)", async function () {
      const { token, owner } = await deployV2Stack();
      const [, recipient] = await ethers.getSigners();
      const amount = ethers.parseEther("100");

      await token.transfer(recipient.address, amount);
      expect(await token.balanceOf(recipient.address)).to.equal(amount);
    });

    it("RewardsManagerV2.claimRewards pays GBIT from a pre-funded pool only", async function () {
      const { token, rewards } = await deployV2Stack();
      const [, participant] = await ethers.getSigners();

      const accrualBasis = ethers.parseEther("100000");
      const rewardAmount = ethers.parseEther("500");
      const latest = await ethers.provider.getBlock("latest");
      const start = BigInt(latest.timestamp) + 3600n;
      const end = start + 365n * 24n * 60n * 60n;

      await rewards.registerParticipant(participant.address, start, end, accrualBasis);
      await advanceForRewardAmount(start, accrualBasis, rewardAmount);
      await rewards.updateRewardBalance(participant.address, rewardAmount);
      await token.transfer(await rewards.getAddress(), rewardAmount);

      const before = await token.balanceOf(participant.address);
      await rewards.connect(participant).claimRewards();
      expect(await token.balanceOf(participant.address) - before).to.equal(rewardAmount);
    });

    it("TreasuryManagerV2.distributeFees splits treasury balance — not user withdrawals", async function () {
      const { treasury, ops, owner } = await deployV2Stack();
      const fee = ethers.parseEther("1");

      await owner.sendTransaction({
        to: await treasury.getAddress(),
        value: fee,
      });

      const opsBefore = await ethers.provider.getBalance(ops.address);
      await treasury.distributeFees();
      const opsAfter = await ethers.provider.getBalance(ops.address);

      expect(opsAfter - opsBefore).to.equal((fee * 4000n) / 10000n);
    });
  });
});
