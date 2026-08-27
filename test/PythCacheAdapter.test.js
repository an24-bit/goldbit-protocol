const { expect } = require("chai");
const { ethers } = require("hardhat");

const PRICE_ID = ethers.id("PYTH-TEST-GOLD");
const EXPECTED_EXPO = -8;
const MAX_CONF_BPS = 500n;
const BPS = 10_000n;

describe("PythCacheAdapter", function () {
  async function latestTimestamp(offsetSeconds = 0n) {
    const block = await ethers.provider.getBlock("latest");
    return BigInt(block.timestamp) + offsetSeconds;
  }

  async function deployMockPyth(overrides = {}) {
    const MockPyth = await ethers.getContractFactory("MockPyth");
    const pyth = await MockPyth.deploy();

    const publishTime = overrides.publishTime ?? (await latestTimestamp());
    await pyth.setPrice(
      PRICE_ID,
      overrides.price ?? 100_000_000n,
      overrides.conf ?? 1_000_000n,
      overrides.expo ?? EXPECTED_EXPO,
      publishTime
    );

    return { pyth, publishTime };
  }

  async function deployAdapter(pyth, options = {}) {
    const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
    return PythCacheAdapter.deploy(
      await pyth.getAddress(),
      options.priceId ?? PRICE_ID,
      options.expectedExpo ?? EXPECTED_EXPO,
      options.maxConfidenceBps ?? MAX_CONF_BPS
    );
  }

  async function refresh(adapter) {
    return adapter.refresh([], { value: 0 });
  }

  describe("PCA-01 constructor", function () {
    it("stores immutable pyth, priceId, expectedExpo, and maxConfidenceBps", async function () {
      const { pyth } = await deployMockPyth();
      const adapter = await deployAdapter(pyth);

      expect(await adapter.pyth()).to.equal(await pyth.getAddress());
      expect(await adapter.priceId()).to.equal(PRICE_ID);
      expect(await adapter.expectedExpo()).to.equal(EXPECTED_EXPO);
      expect(await adapter.maxConfidenceBps()).to.equal(MAX_CONF_BPS);
    });

    it("reverts ZeroPythAddress", async function () {
      const { pyth } = await deployMockPyth();
      const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
      await expect(
        PythCacheAdapter.deploy(ethers.ZeroAddress, PRICE_ID, EXPECTED_EXPO, MAX_CONF_BPS)
      ).to.be.revertedWithCustomError(PythCacheAdapter, "ZeroPythAddress");
      expect(await pyth.getAddress()).to.not.equal(ethers.ZeroAddress);
    });

    it("reverts InvalidPythContract for non-contract address", async function () {
      const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
      await expect(
        PythCacheAdapter.deploy(
          "0x000000000000000000000000000000000000dead",
          PRICE_ID,
          EXPECTED_EXPO,
          MAX_CONF_BPS
        )
      ).to.be.revertedWithCustomError(PythCacheAdapter, "InvalidPythContract");
    });

    it("reverts ZeroPriceId", async function () {
      const { pyth } = await deployMockPyth();
      const PythCacheAdapter = await ethers.getContractFactory("PythCacheAdapter");
      await expect(
        PythCacheAdapter.deploy(await pyth.getAddress(), ethers.ZeroHash, EXPECTED_EXPO, MAX_CONF_BPS)
      ).to.be.revertedWithCustomError(PythCacheAdapter, "ZeroPriceId");
    });
  });

  describe("PCA-02 refresh updates cache", function () {
    it("writes cache on successful refresh", async function () {
      const { pyth } = await deployMockPyth({ price: 2_000_000_000_000n });
      const adapter = await deployAdapter(pyth);

      await refresh(adapter);

      expect(await adapter.cacheInitialized()).to.equal(true);
      const cached = await adapter.cachedPrice();
      expect(cached.price18).to.equal(2_000_000_000_000n * 10n ** 10n);
    });
  });

  describe("PCA-03 getPriceData", function () {
    it("returns normalized price18 and publishTime as updatedAt", async function () {
      const publishTime = await latestTimestamp();
      const { pyth } = await deployMockPyth({ price: 1_500_000_000n, publishTime });
      const adapter = await deployAdapter(pyth);
      await refresh(adapter);

      const [price, updatedAt] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(1_500_000_000n * 10n ** 10n);
      expect(updatedAt).to.equal(publishTime);
    });
  });

  describe("PCA-04 expo normalization", function () {
    it("scales expo -8 to 18 decimals", async function () {
      const { pyth } = await deployMockPyth({ price: 50_000_000_000n, expo: -8 });
      const adapter = await deployAdapter(pyth, { expectedExpo: -8 });
      await refresh(adapter);

      const [price] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(ethers.parseUnits("500", 18));
    });

    it("leaves expo -18 unchanged", async function () {
      const raw = 2_500_000_000_000_000_000n;
      const { pyth } = await deployMockPyth({ price: raw, expo: -18, conf: 0n });
      const adapter = await deployAdapter(pyth, { expectedExpo: -18 });
      await refresh(adapter);

      const [price] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(raw);
    });

    it("rounds down when expo is below -18", async function () {
      const { pyth } = await deployMockPyth({ price: 12_345n, expo: -20, conf: 0n });
      const adapter = await deployAdapter(pyth, { expectedExpo: -20 });
      await refresh(adapter);

      const [price] = await adapter.getPriceData.staticCall();
      expect(price).to.equal(123n);
    });
  });

  describe("PCA-05 non-positive price", function () {
    it("reverts when price is zero", async function () {
      const { pyth } = await deployMockPyth({ price: 0n });
      const adapter = await deployAdapter(pyth);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "NonPositivePrice");
    });

    it("reverts when price is negative", async function () {
      const { pyth } = await deployMockPyth({ price: -1n });
      const adapter = await deployAdapter(pyth);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "NonPositivePrice");
    });
  });

  describe("PCA-06 confidence validation", function () {
    it("reverts ConfidenceTooWide when conf exceeds maxConfidenceBps", async function () {
      const price = 1_000_000_000n;
      const conf = (price * (MAX_CONF_BPS + 1n)) / BPS;
      const { pyth } = await deployMockPyth({ price, conf });
      const adapter = await deployAdapter(pyth);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "ConfidenceTooWide");
    });
  });

  describe("PCA-07 invalid publishTime", function () {
    it("reverts when publishTime is zero", async function () {
      const { pyth } = await deployMockPyth();
      const adapter = await deployAdapter(pyth);
      await pyth.setPrice(PRICE_ID, 1_000_000_000n, 1_000_000n, EXPECTED_EXPO, 0n);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "InvalidPublishTime");
    });

    it("reverts when publishTime is too far in the future", async function () {
      const future = (await latestTimestamp()) + 16n * 60n;
      const { pyth } = await deployMockPyth({ publishTime: future });
      const adapter = await deployAdapter(pyth);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "InvalidPublishTime");
    });
  });

  describe("PCA-08 cache not initialized", function () {
    it("reverts CacheNotInitialized before first refresh", async function () {
      const { pyth } = await deployMockPyth();
      const adapter = await deployAdapter(pyth);

      await expect(adapter.getPriceData.staticCall()).to.be.revertedWithCustomError(
        adapter,
        "CacheNotInitialized"
      );
    });
  });

  describe("PCA-09 overflow protection", function () {
    it("reverts PriceOverflow when scaling up overflows", async function () {
      const largeExpo = 50;
      const price = 9_223_372_036_854_775_807n;
      const { pyth } = await deployMockPyth({ price, expo: largeExpo });
      const adapter = await deployAdapter(pyth, { expectedExpo: largeExpo });

      await expect(refresh(adapter)).to.be.revertedWithCustomError(adapter, "PriceOverflow");
    });
  });

  describe("PCA-10 invalid refresh", function () {
    it("reverts on update failure and leaves cache unchanged", async function () {
      const { pyth } = await deployMockPyth({ price: 1_000_000_000n });
      const adapter = await deployAdapter(pyth);
      await refresh(adapter);

      const before = await adapter.cachedPrice();
      await pyth.setRevertOnUpdate(true);

      await expect(refresh(adapter)).to.be.reverted;
      const after = await adapter.cachedPrice();
      expect(after.price18).to.equal(before.price18);
      expect(after.publishTime).to.equal(before.publishTime);
    });
  });

  describe("PCA-11 publishTime not advanced", function () {
    it("reverts PublishTimeNotAdvanced when publishTime does not increase", async function () {
      const publishTime = await latestTimestamp();
      const { pyth } = await deployMockPyth({ price: 1_000_000_000n, publishTime });
      const adapter = await deployAdapter(pyth);
      await refresh(adapter);

      await expect(refresh(adapter)).to.be.revertedWithCustomError(
        adapter,
        "PublishTimeNotAdvanced"
      );
    });
  });
});
