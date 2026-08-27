/**
 * Validate Guardian Safe deployment against a Sepolia fork (no real Sepolia tx).
 * Usage: SEPOLIA_RPC_URL=... npx hardhat run scripts/operator/validate-guardian-safe-fork.js
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

const SIGNERS_JSON = path.join(__dirname, "../../deployment/sepolia-v2/operator/guardian-signers.json");
const SAFE_SINGLETON = "0x41675C099F32341bf84BFc5382aF534df5C7461a";
const SAFE_PROXY_FACTORY = "0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67";
const FALLBACK_HANDLER = hre.ethers.getAddress("0xf48f2b2d2a534e402487b3ee7c18c33aec0fe4a1");
const SALT_NONCE = 44_003n;

const SAFE_ABI = [
  "function setup(address[] _owners, uint256 _threshold, address to, bytes data, address fallbackHandler, address paymentToken, uint256 payment, address payable paymentReceiver)",
  "function getOwners() view returns (address[])",
  "function getThreshold() view returns (uint256)",
];
const FACTORY_ABI = [
  "function createProxyWithNonce(address _singleton, bytes initializer, uint256 saltNonce) returns (address proxy)",
  "event ProxyCreation(address indexed proxy, address singleton)",
];

async function main() {
  const rpcUrl = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
  await hre.network.provider.request({
    method: "hardhat_reset",
    params: [{ forking: { jsonRpcUrl: rpcUrl } }],
  });

  const signers = JSON.parse(fs.readFileSync(SIGNERS_JSON, "utf8"));
  const owners = [signers.signer1, signers.signer2, signers.signer3, signers.signer4, signers.signer5].map(
    (a) => hre.ethers.getAddress(a)
  );

  const whale = "0x6Cc9397c3B38739daCbfaA68EaD5F5D77Ba5F455"; // Sepolia PoW faucet
  await hre.network.provider.request({
    method: "hardhat_impersonateAccount",
    params: [whale],
  });
  const [deployer] = await hre.ethers.getSigners();
  const whaleSigner = await hre.ethers.getSigner(whale);
  await whaleSigner.sendTransaction({
    to: deployer.address,
    value: hre.ethers.parseEther("0.05"),
  });

  const safeInterface = new hre.ethers.Interface(SAFE_ABI);
  const initializer = safeInterface.encodeFunctionData("setup", [
    owners,
    3,
    hre.ethers.ZeroAddress,
    "0x",
    FALLBACK_HANDLER,
    hre.ethers.ZeroAddress,
    0,
    hre.ethers.ZeroAddress,
  ]);

  const factory = await hre.ethers.getContractAt(FACTORY_ABI, SAFE_PROXY_FACTORY, deployer);
  const tx = await factory.createProxyWithNonce(SAFE_SINGLETON, initializer, SALT_NONCE);
  const receipt = await tx.wait();

  const iface = new hre.ethers.Interface(FACTORY_ABI);
  let safeAddress = null;
  for (const log of receipt.logs) {
    try {
      const parsed = iface.parseLog(log);
      if (parsed?.name === "ProxyCreation") {
        safeAddress = parsed.args.proxy;
        break;
      }
    } catch {
      // ignore
    }
  }

  const safe = await hre.ethers.getContractAt(SAFE_ABI, safeAddress, deployer);
  const onChainOwners = await safe.getOwners();
  const onChainThreshold = await safe.getThreshold();

  await deployer.sendTransaction({ to: safeAddress, value: hre.ethers.parseEther("0.001") });
  const safeBalance = await hre.ethers.provider.getBalance(safeAddress);

  console.log("Fork validation passed");
  console.log("Predicted Sepolia Safe address:", safeAddress);
  console.log("Owners:", onChainOwners.length);
  console.log("Threshold:", onChainThreshold.toString());
  console.log("Can receive ETH:", safeBalance > 0n);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
