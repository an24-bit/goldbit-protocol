/**
 * Check Sepolia deployer balance.
 * Usage: SEPOLIA_RPC_URL=... npm run check:balance
 */

const { ethers } = require("ethers");
const path = require("path");
const fs = require("fs");

const DEPLOYER_CREDENTIALS = path.join(
  __dirname,
  "../../deployment/sepolia-v2/operator/deployer.credentials.env"
);

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const line of fs.readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    out[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
  }
  return out;
}

async function main() {
  const deployerEnv = loadEnvFile(DEPLOYER_CREDENTIALS);
  const addr = process.env.DEPLOYER_ADDRESS || deployerEnv.DEPLOYER_ADDRESS;
  if (!addr) throw new Error("DEPLOYER_ADDRESS not found");

  const rpcUrl = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
  const provider = new ethers.JsonRpcProvider(rpcUrl, 11155111, { staticNetwork: true });
  const balance = await provider.getBalance(addr);
  const eth = ethers.formatEther(balance);

  console.log("Network: sepolia (11155111)");
  console.log("Deployer:", addr);
  console.log("Balance:", eth, "ETH");
  console.log("Minimum (Safe deploy): 0.01 ETH");
  console.log("Recommended (full deploy): 0.05 ETH");
  console.log("Funded:", balance >= ethers.parseEther("0.01") ? "YES" : "NO");
}

main().catch((err) => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
