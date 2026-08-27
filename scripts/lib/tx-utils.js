const DEFAULT_TX_WAIT_TIMEOUT_MS = 180_000;

function logStep(prefix, message) {
  const stamp = new Date().toISOString().slice(11, 19);
  console.log(`[${stamp}] ${prefix} ${message}`);
}

async function waitForTransaction(tx, label, timeoutMs = DEFAULT_TX_WAIT_TIMEOUT_MS) {
  if (!tx?.hash) {
    throw new Error(`${label}: missing transaction hash`);
  }
  logStep(label, `submitted ${tx.hash}`);
  const receipt = await tx.wait(1, timeoutMs);
  if (!receipt) {
    throw new Error(`${label}: no receipt within ${timeoutMs}ms`);
  }
  logStep(label, `confirmed block ${receipt.blockNumber}`);
  return receipt;
}

module.exports = {
  DEFAULT_TX_WAIT_TIMEOUT_MS,
  logStep,
  waitForTransaction,
};
