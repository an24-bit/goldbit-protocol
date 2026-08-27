# Goldbit Protocol — Operations Reference (Factual)

**Version:** 1.0 | **Date:** 2026-06-17  
**Network:** Sepolia testnet only (STEP 53) | **Mainnet:** Not deployed  
**Disclaimer:** Technical summary. Not legal advice.

---

## 1. Are you holding people's assets or money?

| Question | Answer |
|----------|--------|
| Do contracts custody user fiat (GBP/USD)? | **No** |
| Do contracts hold user portfolio assets (gold, BTC, bonds)? | **No** — no `AssetVault` on testnet; allocation is **planning weights only** |
| Do contracts execute trades / rebalances? | **No** — `generateRebalancePlan` emits **deltas only** |
| What exists on-chain? | GBIT token (ERC-20), rules state, oracle reads, treasury **protocol fee** routing, loyalty reward **claims from pre-funded pool** |
| Who holds GBIT today? | Deployer/founder EOA (~100% on testnet) |
| User deposits? | **None** — no UK retail, no public sale, no investor money in protocol contracts |

**Treasury "emergency wallet"** = 15% of **protocol fees** sent to a designated ops wallet — **not** automatic transfer of user money on drawdown.

---

## 2. Rebalancing — how it works

**Contract:** `AllocationEngineV2`

| Function | What it does |
|----------|----------------|
| `getTargetAllocations()` | Returns target weights (default 25/25/25/15/10 in BPS) |
| `updateAllocation(config)` | Owner changes target weights (must sum to 10,000 BPS) |
| `generateRebalancePlan(currentAllocations)` | Computes **signed deltas**: `targetBps - currentBps` per sleeve |
| `validateAllocationModel()` | View — still works during global pause |

**What it does NOT do:** Buy, sell, swap, or move any assets. No DEX, no custody, no execution layer.

**Default targets (BPS):** Gold 2500 · Sovereign/bonds 2500 · USDC/cash 2500 · Crypto 1500 · Metals 1000

---

## 3. Risk rules & "emergency" (drawdown) — how it works

**Contract:** `RulesEngineV2` + `RecoveryCoordinatorV2`

| Step | On-chain behaviour |
|------|-------------------|
| Track peak | `highWaterMark` per asset sleeve |
| 7% breach | `MAX_DRAWDOWN_BPS = 700` → floor = peak × 93% |
| Safety exit | `triggerSafetyExit` → sleeve state `SAFETY_EXIT` (rule signal, not trade) |
| Recovery monitor | `startRecoveryMonitoring` → `RECOVERY_MONITOR` |
| Hurdle check | `RecoveryCoordinatorV2` — price must clear reentry hurdle (all-time high at safety exit) |
| Return to active | `triggerRecovery` after oracle-validated assessment passes hurdle |

**Contract:** `EmergencyController` (separate — **global protocol pause**)

| State | Meaning |
|-------|---------|
| `NORMAL` | Operations allowed |
| `PAUSED` | `activatePause` — blocks gated module writes |
| `INCIDENT_REVIEW` | Review before `resumeOperations` |

Paused modules: allocation updates, rebalance plans, treasury distribution, most governance writes, reward claims.

---

## 4. Treasury fee routing — how it works

**Contract:** `TreasuryManagerV2`

| Function | What it does |
|----------|----------------|
| `distributeFees()` | Splits **ETH balance in treasury contract** |
| `distributeFees(token)` | Splits **ERC20 balance in treasury contract** |
| `set*Wallet` | Owner updates routing addresses |

**Split:** Ops 40% · Dev 25% · Emergency 15% · Insurance 10% · Growth 10%

Fees must be **sent to the treasury contract first** (e.g. protocol revenue). This is **not** user deposit safeguarding.

---

## 5. Governance — how it works (Phase 1)

**Contracts:** `GovernanceV2` + `GovernanceExecutorV2`

| Step | Function | Who |
|------|----------|-----|
| 1 | `createProposal(title, description)` | Owner (founder) |
| 2 | `approveProposal(id, actions[])` | Owner — binds action hash |
| 3 | Wait | 48h timelock (`DEFAULT_TIMELOCK_DURATION`) |
| 4 | `executeProposal(id, actions[])` | Owner → executor runs allowlisted calls |

**Allowlisted executor actions (examples):** oracle feed updates, allocation config, treasury wallet changes, rules asset register, rewards participant register.

**Not active:** Gnosis Safes deployed on testnet but **inactive**. Not DAO voting.

---

## 6. GBIT token & rewards

**`GoldbitToken`:** 10M max supply minted once to deployer; no further mint.

**`RewardsManagerV2`:** Loyalty participants **claim GBIT** from a pool funded by owner — not staking yield from external assets. Max rate 500 BPS (5%) annual on accrual basis; max duration 5 years.

---

## 7. Web3 stack map

```
User wallet (none required today)
        │
        ▼
GoldbitToken (GBIT) ── not backed by portfolio assets
        │
        ├── OracleManagerV2 ── Chainlink/Pyth price reads
        ├── RulesEngineV2 ── drawdown / safety / recovery states
        ├── RecoveryCoordinatorV2 ── hurdle-based recovery gate (aligned with backtest)
        ├── AllocationEngineV2 ── target weights + rebalance PLAN
        ├── TreasuryManagerV2 ── fee split (if fees deposited)
        ├── RewardsManagerV2 ── loyalty claims
        ├── GovernanceV2 ── proposals + 48h timelock
        ├── GovernanceExecutorV2 ── allowlisted admin calls
        └── EmergencyController ── global pause
```

**Not deployed on Sepolia:** `AssetVault`, trade execution, fiat rails, mainnet.

---

## 8. Landing page vs on-chain logic

| Element | Landing / backtest | Sepolia contracts | Match? |
|---------|-------------------|-------------------|--------|
| Mandate weights 25/25/25/15/10 | `goldbitMandate.ts`, backtest `POLICY` | `AllocationEngineV2` defaults | **Yes** |
| 7% trailing drawdown trigger | `DRAWDOWN_TRIGGER_THRESHOLD: 0.07` | `RulesEngineV2` `MAX_DRAWDOWN_BPS = 700` | **Yes** |
| Safety exit friction ~0.8% | `MODEL_SAFETY_EXIT_FRICTION` / backtest | **Off-chain model only** — not on-chain fee | **Model only** |
| Recovery reset friction ~0.5% | `MODEL_RECOVERY_RESET_FRICTION` / backtest | **Off-chain model only** | **Model only** |
| Historical backtest chart | `backtest-negative-momentum.mjs` → JSON | **Not executed on-chain** | **Illustrative simulation** |
| LiveVault NAV | `useIntrinsicNav` — spot basket index | **Not connected to Sepolia** | **Illustrative dashboard** |
| Scenario slider returns | `scenarioCalculator.ts` — backtest multiples | **Not on-chain** | **Illustrative** |
| Phase 1 loyalty ~5%/yr | Site + backtest overlay | `RewardsManagerV2` accrual caps exist | **Concept aligned; not live product** |

**Bottom line:** Mandate math and 7% rule **align** between site and contracts. The **chart, NAV widget, and scenario calculator are simulations** — they do not run your Sepolia contracts.

---

## 9. FCA posture (factual, not legal advice)

| Factor | Today |
|--------|-------|
| Holding client money/crypto? | **No** |
| UK retail offering? | **No** |
| Authorisation? | **None** |
| Innovation Pathways / Sandbox? | **Not available** for new crypto apps |
| Appropriate route | **PASS** + **FSMA gateway** (if in scope at UK launch) |
| Custody / dealing triggers | **Would apply** if you later hold client assets or sell GBIT to UK consumers without authorisation |
| Honest testnet posture | **FCA-friendly framing** — no false approval claims; not "FCA approved" |

Testnet-only + no custody + no UK retail = **lower immediate regulatory exposure**, but **not a free pass** for future marketing or token sales.

---

## 10. Key functions checklist (store this)

### Allocation
- `AllocationEngineV2.generateRebalancePlan`
- `AllocationEngineV2.updateAllocation`
- `AllocationEngineV2.getTargetAllocations`

### Risk / emergency rules
- `RulesEngineV2.triggerSafetyExit`
- `RulesEngineV2.checkDrawdown`
- `RulesEngineV2.getDrawdownFloorPrice`
- `RecoveryCoordinatorV2` (hurdle-based recovery — aligned with landing-page backtest)
- `EmergencyController.activatePause` / `resumeOperations`

### Treasury
- `TreasuryManagerV2.distributeFees`
- `TreasuryManagerV2.setEmergencyWallet` (and other wallet setters)

### Governance
- `GovernanceV2.createProposal` → `approveProposal` → `executeProposal`
- `GovernanceExecutorV2.executeProposalActions`

### Token / rewards
- `GoldbitToken` — fixed supply, burnable
- `RewardsManagerV2.claimRewards` / `registerParticipant`

---

---

## 11. Cash-out and exit (FCA / investors / diligence)

**Full letter:** `letters/Part-07-Cash-Out-Exit-and-Liquidity.md`

| Audience | Exit today |
|----------|------------|
| **Equity investors** (Goldbit Ltd shares) | Off-chain: secondary, M&A, IPO, buyback — **not smart contracts** |
| **GBIT holders** | Transfer/sell on external market; optional burn; `claimRewards` = GBIT from pre-funded pool only — **no redemption for basket/fiat** |
| **Future users** | **Not built** — no deposit, withdraw, or fiat rails |
| **“Safety exit” on-chain** | `RulesEngineV2` state signal only — **not cash to anyone** |

**Proof:** `npm run validate:exit-surfaces` · `test/ExitSurfaces.test.js` · `test/liquidity/RedemptionFlow.test.js`

**Live product design:** `Goldbit_10_10_Blueprint.md` · `LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md`

**Blueprint modules (local / Sepolia prototype):** `FeeCollector` · `ClientPoolLedgerStub` · `VestingFactory` — validate: `npm run validate:blueprint-demo`

---

*Sepolia manifest: `deployments/sepolia-v2/addresses.json`*
