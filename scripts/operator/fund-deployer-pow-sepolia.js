/**
 * Fund deployer via Sepolia PoW faucet (browser automation).
 * Usage: node scripts/operator/fund-deployer-pow-sepolia.js
 */

const puppeteer = require("puppeteer");
const { ethers } = require("ethers");
const path = require("path");
const fs = require("fs");

const DEPLOYER_CREDENTIALS = path.join(
  __dirname,
  "../../deployment/sepolia-v2/operator/deployer.credentials.env"
);
const FAUCET_URL = "https://sepolia-faucet.pk910.de/";
const MIN_BALANCE_ETH = 0.01;
const RPC_URL = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";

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

async function getBalance(address) {
  const provider = new ethers.JsonRpcProvider(RPC_URL, 11155111, { staticNetwork: true });
  return provider.getBalance(address);
}

async function clickButtonByText(page, pattern) {
  const buttons = await page.$$("button");
  for (const btn of buttons) {
    const text = await page.evaluate((el) => el.textContent.trim(), btn);
    if (pattern.test(text)) {
      await btn.click();
      return text;
    }
  }
  return null;
}

async function main() {
  const deployerEnv = loadEnvFile(DEPLOYER_CREDENTIALS);
  const addr = deployerEnv.DEPLOYER_ADDRESS;
  if (!addr) throw new Error("DEPLOYER_ADDRESS missing");

  const before = await getBalance(addr);
  console.log("Deployer:", addr);
  console.log("Balance before:", ethers.formatEther(before), "ETH");

  if (before >= ethers.parseEther(String(MIN_BALANCE_ETH))) {
    console.log("Already funded.");
    return;
  }

  const browser = await puppeteer.launch({
    headless: process.env.HEADLESS === "false" ? false : "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(120000);
    await page.goto(FAUCET_URL, { waitUntil: "networkidle2" });

    const input = await page.waitForSelector('input[placeholder*="ETH address"]');
    await input.click({ clickCount: 3 });
    await input.type(addr, { delay: 10 });

    const startText = await clickButtonByText(page, /start mining/i);
    if (!startText) throw new Error("Start Mining button not found");
    console.log("Clicked:", startText);

    await new Promise((r) => setTimeout(r, 5000));
    const bodyAfterStart = await page.evaluate(() => document.body.innerText.slice(0, 800));
    console.log("Page state:", bodyAfterStart.replace(/\s+/g, " ").slice(0, 400));

    console.log("Mining... polling up to 45 minutes for claimable balance.");

    const deadline = Date.now() + 45 * 60 * 1000;
    while (Date.now() < deadline) {
      const onChain = await getBalance(addr);
      if (onChain >= ethers.parseEther(String(MIN_BALANCE_ETH))) {
        console.log("Funded on-chain:", ethers.formatEther(onChain), "ETH");
        return;
      }

      const pageText = await page.evaluate(() => document.body.innerText);
      const claimClicked = await clickButtonByText(page, /claim/i);
      if (claimClicked) {
        console.log("Clicked:", claimClicked);
        await new Promise((r) => setTimeout(r, 30000));
        const afterClaim = await getBalance(addr);
        if (afterClaim >= ethers.parseEther(String(MIN_BALANCE_ETH))) {
          console.log("Funded on-chain:", ethers.formatEther(afterClaim), "ETH");
          return;
        }
      }

      if (/captcha|hcaptcha|verify you are human/i.test(pageText)) {
        console.log("Captcha detected — waiting for resolution (headless may fail).");
      }

      const balanceMatch = pageText.match(/([\d.]+)\s*Po?W?C/i);
      if (balanceMatch) {
        console.log("Mined balance:", balanceMatch[1], "PoWC");
      }

      await new Promise((r) => setTimeout(r, 20000));
    }

    throw new Error("Mining timeout — fund manually at " + FAUCET_URL);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
