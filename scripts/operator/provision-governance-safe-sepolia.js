/**
 * STEP 44C.4 — Provision Governance Safe on Sepolia (3-of-5).
 *
 * Usage:
 *   SEPOLIA_RPC_URL=... PRIVATE_KEY=... node scripts/operator/provision-governance-safe-sepolia.js
 */

const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const OPERATOR_DIR = path.join(__dirname, "../../deployment/sepolia-v2/operator");
const SIGNERS_JSON = path.join(OPERATOR_DIR, "governance-signers.json");
const SIGNERS_PRIVATE = path.join(OPERATOR_DIR, "governance-signers.private.env");
const SIGNERS_CREDENTIALS = path.join(OPERATOR_DIR, "governance-signers.credentials.env");
const GOVERNANCE_SAFE_JSON = path.join(OPERATOR_DIR, "governance-safe.json");
const GOVERNANCE_SAFE_CREDENTIALS = path.join(OPERATOR_DIR, "governance-safe.credentials.env");
const DEPLOYER_CREDENTIALS = path.join(OPERATOR_DIR, "deployer.credentials.env");

const SAFE_SINGLETON = "0x41675C099F32341bf84BFc5382aF534df5C7461a";
const SAFE_PROXY_FACTORY = "0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67";
const FALLBACK_HANDLER = ethers.getAddress("0xf48f2b2d2a534e402487b3ee7c18c33aec0fe4a1");
const THRESHOLD = 3;
const OWNER_COUNT = 5;
const SALT_NONCE = 44_004n; // deterministic project salt for STEP 44C.4

const SAFE_ABI = [
  "function setup(address[] _owners, uint256 _threshold, address to, bytes data, address fallbackHandler, address paymentToken, uint256 payment, address payable paymentReceiver)",
  "function getOwners() view returns (address[])",
  "function getThreshold() view returns (uint256)",
];

const FACTORY_ABI = [
  "function createProxyWithNonce(address _singleton, bytes initializer, uint256 saltNonce) returns (address proxy)",
  "event ProxyCreation(address indexed proxy, address singleton)",
];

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

function loadJsonAddresses(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return Object.values(data).filter((v) => typeof v === "string" && v.startsWith("0x"));
}

function uniqueAddresses(addresses) {
  const seen = new Set();
  for (const addr of addresses) {
    const checksum = ethers.getAddress(addr);
    if (seen.has(checksum)) {
      throw new Error(`Duplicate owner address: ${checksum}`);
    }
    seen.add(checksum);
  }
  return [...seen];
}

function loadForbiddenAddresses() {
  const deployer = loadEnvFile(DEPLOYER_CREDENTIALS).DEPLOYER_ADDRESS;
  const treasury = loadJsonAddresses(path.join(OPERATOR_DIR, "treasury-wallets.json"));
  const guardian = loadJsonAddresses(path.join(OPERATOR_DIR, "guardian-signers.json"));
  const guardianSafe = loadJsonAddresses(path.join(OPERATOR_DIR, "guardian-safe.json"));
  return new Set(
    [deployer, ...treasury, ...guardian, ...guardianSafe].map((a) => ethers.getAddress(a))
  );
}

function ensureGovernanceSigners() {
  if (fs.existsSync(SIGNERS_JSON)) {
    const data = JSON.parse(fs.readFileSync(SIGNERS_JSON, "utf8"));
    const owners = [
      data.signer1,
      data.signer2,
      data.signer3,
      data.signer4,
      data.signer5,
    ].filter(Boolean);
    if (owners.length !== OWNER_COUNT) {
      throw new Error("governance-signers.json must contain 5 signer addresses");
    }
    return uniqueAddresses(owners);
  }

  const forbidden = loadForbiddenAddresses();
  const created = new Date().toISOString();
  const wallets = [];
  while (wallets.length < OWNER_COUNT) {
    const wallet = ethers.Wallet.createRandom();
    if (!forbidden.has(wallet.address)) {
      wallets.push(wallet);
      forbidden.add(wallet.address);
    }
  }

  const signersJson = {
    signer1: wallets[0].address,
    signer2: wallets[1].address,
    signer3: wallets[2].address,
    signer4: wallets[3].address,
    signer5: wallets[4].address,
    network: "sepolia",
    created,
    purpose: "Governance Safe owners (3-of-5)",
  };

  const privateLines = [
    "# Goldbit Governance signer private keys — GITIGNORED — offline backup only",
    `# Created: ${created}`,
    ...wallets.map((w, i) => `GOVERNANCE_SIGNER_${i + 1}_PRIVATE_KEY=${w.privateKey}`),
  ];

  const credentialLines = [
    "# Goldbit Governance signer addresses — GITIGNORED",
    `# Created: ${created}`,
    ...wallets.map((w, i) => `GOVERNANCE_SIGNER_${i + 1}_ADDRESS=${w.address}`),
  ];

  fs.mkdirSync(OPERATOR_DIR, { recursive: true });
  fs.writeFileSync(SIGNERS_JSON, `${JSON.stringify(signersJson, null, 2)}\n`);
  fs.writeFileSync(SIGNERS_PRIVATE, `${privateLines.join("\n")}\n`);
  fs.writeFileSync(SIGNERS_CREDENTIALS, `${credentialLines.join("\n")}\n`);

  console.log("Generated governance signers:", SIGNERS_JSON);
  return uniqueAddresses(wallets.map((w) => w.address));
}

async function main() {
  const deployerEnv = loadEnvFile(DEPLOYER_CREDENTIALS);
  const rpcUrl = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
  const privateKey = process.env.PRIVATE_KEY || deployerEnv.PRIVATE_KEY;

  if (!privateKey) {
    throw new Error("PRIVATE_KEY is required (env or deployer.credentials.env)");
  }

  const owners = ensureGovernanceSigners();
  const provider = new ethers.JsonRpcProvider(rpcUrl, 11155111, { staticNetwork: true });
  const wallet = new ethers.Wallet(privateKey, provider);

  const balance = await provider.getBalance(wallet.address);
  console.log("Deployer:", wallet.address);
  console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    throw new Error("Deployer unfunded — fund deployer before Governance Safe creation.");
  }

  const safeInterface = new ethers.Interface(SAFE_ABI);
  const initializer = safeInterface.encodeFunctionData("setup", [
    owners,
    THRESHOLD,
    ethers.ZeroAddress,
    "0x",
    FALLBACK_HANDLER,
    ethers.ZeroAddress,
    0,
    ethers.ZeroAddress,
  ]);

  const factory = new ethers.Contract(SAFE_PROXY_FACTORY, FACTORY_ABI, wallet);
  const tx = await factory.createProxyWithNonce(SAFE_SINGLETON, initializer, SALT_NONCE);
  console.log("Safe deploy tx:", tx.hash);
  const receipt = await tx.wait();
  console.log("Safe deploy confirmed in block", receipt.blockNumber);

  const iface = new ethers.Interface(FACTORY_ABI);
  let safeAddress = null;
  for (const log of receipt.logs) {
    try {
      const parsed = iface.parseLog(log);
      if (parsed && parsed.name === "ProxyCreation") {
        safeAddress = parsed.args.proxy;
        break;
      }
    } catch {
      // ignore unrelated logs
    }
  }

  if (!safeAddress) {
    throw new Error("Could not parse ProxyCreation event from factory transaction");
  }

  safeAddress = ethers.getAddress(safeAddress);
  const safe = new ethers.Contract(safeAddress, SAFE_ABI, provider);

  const onChainOwners = await safe.getOwners();
  const onChainThreshold = await safe.getThreshold();
  const code = await provider.getCode(safeAddress);

  const validation = {
    deployed: code !== "0x",
    ownerCount: Number(onChainOwners.length),
    threshold: Number(onChainThreshold),
    ownersMatch: owners.every((o) => onChainOwners.map(ethers.getAddress).includes(ethers.getAddress(o))),
  };

  let fundTxHash = null;
  const safeBalanceBefore = await provider.getBalance(safeAddress);
  if (safeBalanceBefore === 0n) {
    const fundTx = await wallet.sendTransaction({
      to: safeAddress,
      value: ethers.parseEther("0.001"),
    });
    fundTxHash = fundTx.hash;
    await fundTx.wait();
  }
  const safeBalance = await provider.getBalance(safeAddress);

  const created = new Date().toISOString();
  const governanceSafe = {
    safeAddress,
    network: "sepolia",
    owners: OWNER_COUNT,
    threshold: THRESHOLD,
    purpose: "Protocol governance owner",
    created,
    deployTxHash: tx.hash,
    fundTxHash,
    ownerAddresses: onChainOwners.map(ethers.getAddress),
    validation: {
      ...validation,
      canReceiveEth: safeBalance > 0n,
      safeBalanceEth: ethers.formatEther(safeBalance),
    },
  };

  fs.writeFileSync(
    GOVERNANCE_SAFE_JSON,
    `${JSON.stringify(
      {
        safeAddress,
        network: "sepolia",
        owners: OWNER_COUNT,
        threshold: THRESHOLD,
        purpose: "Protocol governance owner",
      },
      null,
      2
    )}\n`
  );

  fs.writeFileSync(
    GOVERNANCE_SAFE_CREDENTIALS,
    [
      "# Goldbit Governance Safe — GITIGNORED",
      `GOVERNANCE_MULTISIG_ADDRESS=${safeAddress}`,
      `GOVERNANCE_MULTISIG=${safeAddress}`,
      "",
    ].join("\n")
  );

  fs.writeFileSync(
    path.join(OPERATOR_DIR, "governance-safe.manifest.json"),
    `${JSON.stringify(governanceSafe, null, 2)}\n`
  );

  console.log("\n=== Governance Safe Provisioned ===");
  console.log("Safe address:", safeAddress);
  console.log("Owners:", validation.ownerCount);
  console.log("Threshold:", validation.threshold);
  console.log("Can receive ETH:", governanceSafe.validation.canReceiveEth);
  console.log("GOVERNANCE_MULTISIG_ADDRESS=", safeAddress);
  console.log("Wrote:", GOVERNANCE_SAFE_JSON);
}

main().catch((err) => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
