const { time } = require("@nomicfoundation/hardhat-network-helpers");

const BPS_DENOMINATOR = 10_000n;
const ANNUAL_RATE_BPS = 500n;
const SECONDS_PER_YEAR = 365n * 24n * 60n * 60n;

/**
 * Minimum elapsed seconds from rewardStart for a given accrual basis to allow `amount`.
 */
function elapsedForAmount(accrualBasis, amount) {
  if (amount === 0n) {
    return 0n;
  }
  return (amount * BPS_DENOMINATOR * SECONDS_PER_YEAR) / (accrualBasis * ANNUAL_RATE_BPS) + 86400n;
}

/**
 * Advances chain time so `updateRewardBalance` can set `amount` under accrual caps.
 */
async function advanceForRewardAmount(rewardStartTimestamp, accrualBasis, amount) {
  const elapsed = elapsedForAmount(accrualBasis, amount);
  await time.increaseTo(rewardStartTimestamp + elapsed);
}

module.exports = {
  BPS_DENOMINATOR,
  ANNUAL_RATE_BPS,
  SECONDS_PER_YEAR,
  elapsedForAmount,
  advanceForRewardAmount,
};
