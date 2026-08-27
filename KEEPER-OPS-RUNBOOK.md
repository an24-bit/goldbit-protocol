# Goldbit — Keeper Operations Runbook

**Version 1.0 · 7 July 2026**

How to run Goldbit's 24/7 monitoring (the "keeper"). Written so you — or a future
hire — can set it up in one sitting.

The keeper watches all 5 asset sleeves, keeps the metal prices fresh, and applies the
7% safety rule and recovery rule automatically. **It never holds anyone's money.** It
signs only small gas transactions from a dedicated keeper wallet.

---

## 1. What the keeper does

Every 60 seconds it:

1. Refreshes gold / silver / platinum prices (Pyth cache).
2. Reads all 5 sleeves (GOLD, SILVER, PLATINUM, BTC, ETH).
3. If a sleeve drops 7% from its peak → signals **safety exit**.
4. If a sleeve in recovery clears its hurdle → signals **recovery** (back to active).
5. Sweeps any protocol fees in the treasury to the routing wallets.

It only ever calls public functions and signs with a **gas-only** keeper key. It cannot
touch user funds or custody.

---

## 2. When to run it

| Stage | Run 24/7? |
|-------|-----------|
| Now (testnet, no customers) | No — weekly `npm run health-check` is enough |
| Investor demo | Optional — run live for a few hours to show it working |
| Live product (mainnet) | Yes — run continuously on a server |

---

## 3. What you need

| Item | Notes |
|------|-------|
| A small cloud server | e.g. DigitalOcean / AWS / Hetzner — cheapest tier is fine |
| Node.js 18+ | Same as the dev machine |
| The `goldbit-platform` repo | Cloned onto the server |
| `SEPOLIA_RPC_URL` | RPC endpoint (later: mainnet RPC) |
| `SEPOLIA_KEEPER_PRIVATE_KEY` | A DEDICATED keeper wallet — gas only, not your main key |
| Small ETH on that wallet | Pays gas — pennies/day on testnet |

**Important:** the keeper key is for **gas only**. Never put significant funds on it.
Never use your main deployer/owner key for the keeper.

---

## 4. First-time setup (on the server)

```bash
# 1. Get the code
git clone <your-repo-url> goldbit-platform
cd goldbit-platform
npm install
npx hardhat compile

# 2. Create the .env file
cp .env.example .env
# then edit .env and set:
#   SEPOLIA_RPC_URL=https://...
#   SEPOLIA_KEEPER_PRIVATE_KEY=0x...   (dedicated gas-only wallet)

# 3. Test WITHOUT sending anything
npm run keeper:dry-run
```

If the dry-run prints all 5 sleeves and ends with
`dry-run complete — no transactions were broadcast`, you're ready.

---

## 5. Run it 24/7 (keep it alive)

Use **pm2** so the keeper restarts automatically if it crashes or the server reboots.

```bash
# Install pm2 once
npm install -g pm2

# Start the keeper under pm2
pm2 start "npm run keeper" --name goldbit-keeper

# Make it survive server reboots
pm2 save
pm2 startup   # then run the command it prints

# Useful commands
pm2 logs goldbit-keeper     # watch live output
pm2 status                  # is it running?
pm2 restart goldbit-keeper  # restart after a config change
pm2 stop goldbit-keeper     # stop it
```

---

## 6. Settings you can tune (optional)

Set these in `.env` if you need to. Defaults are sensible.

| Variable | Default | Meaning |
|----------|---------|---------|
| `KEEPER_POLL_MS` | 60000 | How often it checks (ms) |
| `KEEPER_TX_TIMEOUT_MS` | 180000 | How long to wait for a tx to confirm |
| `KEEPER_MIN_ETH_WEI` | 0.01 ETH | Min treasury ETH before it sweeps fees |
| `KEEPER_MIN_GBIT_WEI` | 1 GBIT | Min treasury GBIT before it sweeps fees |
| `KEEPER_UPDATE_HWM` | on | Track new price peaks |

---

## 7. If something goes wrong

| Symptom | Likely cause | What to do |
|---------|--------------|------------|
| `SEPOLIA_KEEPER_PRIVATE_KEY is not set` | Missing key in `.env` | Add the dedicated keeper key |
| `signer has 0 ETH` | Keeper wallet empty | Send a little test/main-net ETH for gas |
| `ALL_ORACLES_UNAVAILABLE` on metals | Prices went stale | Run `npm run refresh:metals-sepolia` (keeper also does this each tick) |
| Keeper stopped | Crash or reboot | `pm2 restart goldbit-keeper`; check `pm2 logs` |
| `EmergencyController is not NORMAL` | Protocol is paused | Expected during a pause — keeper waits, does nothing |

**Weekend note:** metal markets close, so gold/silver/platinum prices can be
"unavailable" outside trading hours. The keeper skips them safely — this is normal,
not a fault.

---

## 8. Health check (run any time, from any machine)

```bash
cd goldbit-platform
npm run health-check
```

Prints PASS/FAIL in plain English and tells you exactly where any problem is.

---

## 9. What this costs to run

| Item | Rough cost |
|------|-----------|
| Small cloud server | £5–20 / month |
| RPC endpoint | Free tier often enough; paid ~£0–40/month |
| Gas (keeper txs) | Pennies/day on testnet; modest on mainnet |

Running the monitoring is **cheap ops** — it is not where the big costs are. The big
funded items are the **security audit** and **legal/FCA** work.

---

## 10. Who runs this when Goldbit is "in business"

- **You or an ops person** keep the keeper alive on the server.
- **Contracts** live on-chain and only change through governance (48h timelock).
- **Users** hold their own GBIT and trade on third-party markets — Goldbit never holds
  their money.
- **Goldbit Ltd** pays server/gas costs from company funds (equity + protocol fees) —
  not from user deposits.

---

*This runbook covers monitoring operations only. It does not involve holding client
money. Single source of truth for the product: `GOLDBIT_CANONICAL_SYSTEM.md`.*
