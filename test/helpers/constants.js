const { ethers } = require("hardhat");

const BPS_DENOMINATOR = 10_000n;
const MAX_SUPPLY = ethers.parseEther("10000000");

const ASSET_GOLD = ethers.id("GOLD");

module.exports = {
  BPS_DENOMINATOR,
  MAX_SUPPLY,
  ASSET_GOLD,
};
