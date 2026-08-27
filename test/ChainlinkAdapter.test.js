const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ChainlinkAdapter", function () {
  async function deployMockAggregator(decimals, round) {
    const MockChainlinkAggregator = await ethers.getContractFactory("MockChainlinkAggregator");
    const agg = await MockChainlinkAggregator.deploy();
    await agg.setDecimals(decimals);
    if (round) {
      await agg.setRoundData(
        round.roundId,
        round.answer,
        round.startedAt,
        round.updatedAt,
        round.answeredInRound
      );
    }
    return agg;
  }

  async function deployAdapter(aggregator) {
    const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
    return ChainlinkAdapter.deploy(await aggregator.getAddress());
  }

  async function defaultRound(overrides = {}) {
    const latest = await ethers.provider.getBlock("latest");
    const now = overrides.updatedAt ?? BigInt(latest.timestamp);
    return {
      roundId: overrides.roundId ?? 100n,
      answer: overrides.answer ?? 100_000_000n,
      startedAt: overrides.startedAt ?? now,
      updatedAt: now,
      answeredInRound: overrides.answeredInRound ?? 100n,
    };
  }

  describe("CA-01 constructor", function () {
    it("stores immutable aggregator and feedDecimals", async function () {
      const agg = await deployMockAggregator(8, await defaultRound());
      const adapter = await deployAdapter(agg);

      expect(await adapter.aggregator()).to.equal(await agg.getAddress());
      expect(await adapter.feedDecimals()).to.equal(8);
    });

    it("reverts ZeroAggregatorAddress", async function () {
      const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
      await expect(ChainlinkAdapter.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        ChainlinkAdapter,
        "ZeroAggregatorAddress"
      );
    });

    it("reverts InvalidAggregator for non-contract address", async function () {
      const ChainlinkAdapter = await ethers.getContractFactory("ChainlinkAdapter");
      await expect(
        ChainlinkAdapter.deploy("0x000000000000000000000000000000000000dead")
      ).to.be.revertedWithCustomError(ChainlinkAdapter, "InvalidAggregator");
    });
  });

  describe("CA-02 eight decimal scaling", function () {
    it("scales 8-decimal answer to 18 decimals", async function () {
      const agg = await deployMockAggregator(
        8,
        await defaultRound({ answer: 50_000_000_000n })
      );
      const adapter = await deployAdapter(agg);

      const [price] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(ethers.parseUnits("500", 18));
    });
  });

  describe("CA-03 eighteen decimal unchanged", function () {
    it("returns 18-decimal answer unchanged", async function () {
      const raw = ethers.parseEther("2500");
      const agg = await deployMockAggregator(18, await defaultRound({ answer: raw }));
      const adapter = await deployAdapter(agg);

      const [price] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(raw);
    });
  });

  describe("CA-04 non-positive answer", function () {
    it("reverts when answer is zero", async function () {
      const agg = await deployMockAggregator(8, await defaultRound({ answer: 0n }));
      const adapter = await deployAdapter(agg);

      await expect(adapter.getPriceData.staticCall()).to.be.revertedWithCustomError(
        adapter,
        "NonPositiveAnswer"
      );
    });

    it("reverts when answer is negative", async function () {
      const agg = await deployMockAggregator(8, await defaultRound({ answer: -1n }));
      const adapter = await deployAdapter(agg);

      await expect(adapter.getPriceData.staticCall()).to.be.revertedWithCustomError(
        adapter,
        "NonPositiveAnswer"
      );
    });
  });

  describe("CA-05 incomplete round", function () {
    it("reverts when answeredInRound < roundId", async function () {
      const agg = await deployMockAggregator(
        8,
        await defaultRound({ roundId: 10n, answeredInRound: 9n })
      );
      const adapter = await deployAdapter(agg);

      await expect(adapter.getPriceData.staticCall()).to.be.revertedWithCustomError(
        adapter,
        "IncompleteRound"
      );
    });
  });

  describe("CA-06 Chainlink updatedAt", function () {
    it("returns Chainlink updatedAt not block.timestamp", async function () {
      const chainUpdatedAt = 1_700_000_000n;
      const agg = await deployMockAggregator(
        8,
        await defaultRound({ updatedAt: chainUpdatedAt })
      );
      const adapter = await deployAdapter(agg);

      const [, updatedAt] = await adapter.getPriceData.staticCall();
      expect(updatedAt).to.equal(chainUpdatedAt);

      const block = await ethers.provider.getBlock("latest");
      expect(updatedAt).to.not.equal(BigInt(block.timestamp));
    });
  });

  describe("CA-07 overflow protection", function () {
    it("reverts PriceOverflow when scaling up overflows", async function () {
      const scaleUp = 10n ** 10n;
      const overflowAnswer = (2n ** 256n - 1n) / scaleUp + 1n;
      const agg = await deployMockAggregator(
        8,
        await defaultRound({ answer: overflowAnswer })
      );
      const adapter = await deployAdapter(agg);

      await expect(adapter.getPriceData.staticCall()).to.be.revertedWithCustomError(
        adapter,
        "PriceOverflow"
      );
    });
  });

  describe("CA-08 aggregator failure", function () {
    it("reverts when aggregator latestRoundData fails", async function () {
      const agg = await deployMockAggregator(8, await defaultRound());
      const adapter = await deployAdapter(agg);
      await agg.setRevertOnRead(true);

      await expect(adapter.getPriceData.staticCall()).to.be.reverted;
    });
  });
});
