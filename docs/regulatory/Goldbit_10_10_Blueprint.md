# Goldbit 10/10 Architectural Blueprint

**Version:** v1.0 Pre-Implementation Lock  
**Date:** 4 July 2026  
**Owner:** Ali Niazi, Founder — Goldbit Ltd  
**Companies House:** 17298438  
**Status:** Authoritative pre-implementation specification — not a live UK consumer product  
**Disclaimer:** Technical and commercial architecture. Not legal advice. Not FCA approval.

---

## Executive summary

Goldbit Ltd is building a **rules-based digital asset framework** with engineering validated on **Ethereum Sepolia testnet**. **No UK consumer-facing service is live today.** No FCA authorisation is held or implied.

This blueprint locks the **Three Doors** commercial model, **transparent fee schedule**, **Door B redemption policy**, **Sepolia infrastructure stub specification**, and **Phase 0–5 roadmap** before further production contract deployment.

| Layer | What it is |
|-------|------------|
| **Door A** | Ordinary shares in Goldbit Ltd — off-chain cap table / SHA |
| **Door B** | Future **Goldbit Units** client product — app + safeguarding partners (TBD) |
| **Door C** | **GBIT** strategic / loyalty grants from growth reserve — vesting + open market only |
| **Sepolia stub** | Infrastructure prototype proving fee routing — **not** live client money |

**What this document is:** Investor-grade, FCA-prep, engineering canonical architecture.  
**What this document is not:** A prospectus, financial promotion, or authorisation application.

---

## Document status matrix

| Door / component | Planned | Stub (Sepolia) | Live UK | FCA required |
|------------------|---------|----------------|---------|--------------|
| **Door A — Equity shares** | ✅ | N/A (off-chain) | Cap table / SHA | Financial promotion / investment law (counsel) |
| **Door B — Goldbit Units** | ✅ | `ClientPoolLedgerStub` + `FeeCollector` | ❌ | Authorisation + safeguarding (if UK retail) |
| **Door C — GBIT grants** | ✅ | `VestingFactory` (deploy when ready) | ❌ | Promotions / cryptoasset classification (counsel) |
| **TreasuryManagerV2** | ✅ | ✅ Deployed | Fee routing infra | Part of future authorisation scope |
| **RulesEngineV2** | ✅ | ✅ Deployed | Rule signals only | Disclosure if marketed |
| **RewardsManagerV2** | ✅ | ✅ Deployed | Loyalty (if enabled) | Separate from allocation vesting |

**Sepolia treasury (canonical):** `TreasuryManagerV2` at `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF`

---

## 1. Corporate reality & reconciliation note

### 1.1 Corporate facts

| Field | Value |
|-------|-------|
| **Company** | Goldbit Ltd |
| **Companies House** | 17298438 |
| **Equity fundraise** | **£2,500,000 for 5% ordinary shares** — off-chain cap table / SHA (SeedLegals or equivalent) |
| **Instrument** | Company equity — **not** GBIT tokens, **not** Goldbit Units |

### 1.2 GBIT token facts

| Field | Value |
|-------|-------|
| **Total supply** | **10,000,000 GBIT** — minted **once** at deploy; **no mint function** |
| **Private allocation** | 500,000 (5%) |
| **Ecosystem reserve** | 6,000,000 (60%) |
| **Growth reserve** | 3,500,000 (35%) — source for Door C grants |
| **Door C cap** | Cumulative grants from growth reserve **≤ 3,500,000 GBIT** |

See `docs/governance/TOKEN_CUSTODY_PLAN.md` and `deployments/sepolia-v2/addresses.json`.

### 1.3 Reconciliation note (whitepaper supersession)

Legacy whitepaper and early marketing language described:

- GBIT **presale** at £5 per token as primary fundraise narrative  
- GBIT as central to “investment” in the basket  
- Staking **5% annual** targets blended with token economics  

**This blueprint supersedes that narrative for all current corporate, investor, and regulatory communications:**

| Legacy narrative | Current framework |
|------------------|-------------------|
| £2.5M presale / token sale | **£2.5M for 5% ordinary shares** in Goldbit Ltd (Door A) |
| GBIT = client product | **Goldbit Units** (Door B) — separate instrument |
| GBIT backed by basket | **GBIT is not backed** by portfolio assets today |
| On-chain mint on deposit | **No mint** — fixed 10M supply |
| Protocol USDC redemption | **Explicitly excluded** |

Historical whitepaper friction figures (**~0.5% orderly / ~0.8% stressed**) remain valid as **execution simulation** only unless separately disclosed as live client charges.

---

## 2. The Three Doors system

### Door A — Equity (Goldbit Ltd ordinary shares)

| Topic | Policy |
|-------|--------|
| **Instrument** | Ordinary shares in Goldbit Ltd |
| **Platform** | Off-chain cap table, SHA, Companies House |
| **Exit paths** | Secondary sale, M&A, corporate buyback, IPO — standard company law |
| **Smart contracts** | **None** for share exit |
| **Timeline** | Typical private company horizon (years, not minutes) |

**Investor line:** *“You are buying company equity. Exit is a company share event — not a protocol withdrawal button.”*

### Door B — Client product (Goldbit Units)

| Topic | Policy |
|-------|--------|
| **Instrument** | **Goldbit Units** — pro-rata client pool position (**not GBIT**) |
| **Platform** | Future FCA-authorised **Goldbit app** (design target) |
| **Partners** | Safeguarding bank/EMI, crypto custodian, broker — **TBD with counsel** |
| **Status** | **Not live** — no UK consumer-facing service today |
| **Cash-out** | See §4 Redemption policy |

### Door C — GBIT grant (loyalty / strategic allocation)

| Topic | Policy |
|-------|--------|
| **Instrument** | GBIT ERC-20 from **growth reserve** (≤ 3.5M cumulative) |
| **Mechanism** | `VestingFactory` → isolated vault per grant |
| **Schedule** | 1-year cliff + 4-year linear unlock (design) |
| **Exit** | Beneficiary claims unlocked GBIT → **open market liquidity only** |
| **Excluded** | No corporate USDC buyback, no basket redemption, no protocol backstop |

**Critical:** Door C **≠** Door A. Equity investors receive **shares**; any GBIT grant requires a **separate grant letter**.

---

### Anti-pattern / never say

| Never say | Say instead |
|-----------|-------------|
| “FCA approved” / “FCA authorised” (today) | “Preparing for UK regulatory pathway; not authorised” |
| “Guaranteed liquidity” / “instant full withdrawal always” | “Design target: partial instant + SLA settlement (Door B)” |
| “GBIT is backed by gold / the basket” | “GBIT is not backed by underlying portfolio assets today” |
| “Sepolia stub = live UK banking” | “Sepolia infrastructure prototype only” |
| “Smart contract = your equity exit” | “Equity exit via cap table / company events (Door A)” |
| “Mint GBIT on deposit” | “Fixed 10M supply; client product uses Units (Door B)” |
| “Smartest cryptocurrency” / guaranteed returns | Rules-based framework; illustrative simulations only |

**Tone rules:** Use **design target**, **prototype**, **subject to regulatory authorisation**, **illustrative simulation**.

---

## 3. Transparent fee schedule

### 3.1 Three cost types (never conflate)

| Type | Rate | Payer | Destination | Nature |
|------|------|-------|-------------|--------|
| **Corporate deposit fee** | **50 BPS (0.5%)** | Client (Door B) | `TreasuryManagerV2` → 5-wallet split | Goldbit platform revenue |
| **Corporate withdrawal fee** | **50 BPS (0.5%)** | Client (Door B) | Same | Goldbit platform revenue |
| **Execution friction** | **~0.5% / ~0.8%** | Client pool NAV | Market spread / execution | **Not** corporate profit — simulation on backtest; live pool impact when execution exists |

**Treasury split (existing):** Operations 40% · Development 25% · Emergency 15% · Insurance 10% · Growth 10%

Fees arrive at `TreasuryManagerV2`; **`distributeFees(token)`** executes the 5-wallet split (keeper/ops step).

### 3.2 Worked example — £10,000 (two scenarios)

*Assumes 1:1 demo NAV for illustration; live NAV varies.*

**Scenario A — Deposit £10,000**

| Line | Amount |
|------|--------|
| Client deposit (gross) | £10,000.00 |
| Corporate deposit fee (50 BPS) | − £50.00 |
| **Net credited to client pool / Units** | **£9,950.00** |

**Scenario B — Withdraw £10,000 gross NAV**

| Line | Amount |
|------|--------|
| Client withdrawal (gross) | £10,000.00 |
| Corporate withdrawal fee (50 BPS) | − £50.00 |
| **Net paid to client** | **£9,950.00** |

**Round-trip platform fees (single deposit + full withdrawal of credited units):** **£99.75** at £10,000 notional (50 BPS on deposit and on net withdrawal balance).

**£100.00** in summary materials refers to **two independent £10,000-notional legs** (Scenario A deposit fee £50 + Scenario B withdrawal fee £50 at full gross exit when pool depth supports it).

**Footnote:** Execution friction (~0.5%/0.8%) applies on **rebalance / safety events** inside the pool model — not necessarily on every deposit/withdraw line item.

### 3.3 Annual management fee

**None at launch** unless counsel and client T&Cs add a separate AUM fee. If added later, document independently — do not stack silently with 50+50 BPS.

---

## 4. Door B redemption policy & emergency pause

### 4.1 Withdrawal flow (design target — not live)

```text
Client taps Withdraw in Goldbit App
    │
    ├── Instant leg (design target ≤25% of gross)
    │     Source: cash / USDC buffer sleeve (~15 minute target)
    │     Path: buffer → client wallet or GBP FPS (partner TBD)
    │
    └── Standard leg (remainder)
          Source: client pool + asset sales via authorised broker
          SLA: same business day, max 24 hours
          Path: settlement → client bank / wallet
```

### 4.2 Money source rules

| Source | Allowed for client withdrawal? |
|--------|-------------------------------|
| Client pool + liquid buffer | **Yes** |
| Goldbit Ltd equity / fundraise | **No** |
| GBIT treasury / growth reserve | **No** |
| New investor deposits (net flows) | May offset operationally — **not** a guarantee |

### 4.3 Emergency / global pause

| State | New deposits | New withdrawals | In-flight / pending withdrawals |
|-------|--------------|-----------------|--------------------------------|
| **NORMAL** | Allowed | Allowed | Processing |
| **PAUSED** | **Blocked** | **Blocked** | **Must complete** — client funds not trapped |

Aligns with `EmergencyController` integration on fee-bearing modules.

---

## 5. Sepolia demo stub specification

### 5.1 Purpose

Prove **Door B fee plumbing** on Sepolia without KYC, safeguarding, or live asset execution.

### 5.2 Components

| Contract | Role |
|----------|------|
| `FeeCollector` | 50 BPS on deposit/withdraw; forwards fees to `TreasuryManagerV2` |
| `ClientPoolLedgerStub` | 1:1 Units ledger + deposit/withdraw using test stablecoin |
| `TreasuryManagerV2` | Existing — receives fees; `distributeFees(token)` splits to 5 wallets |

### 5.3 Interfaces (conceptual — no Solidity in this doc)

**IFeeBearingClientFlow (future app backend implements)**

- `deposit(gross)` — client funds in  
- `withdraw(grossUnits)` — client funds out  

**ClientPoolLedgerStub (Sepolia prototype)**

- `deposit(grossAmount)` — pulls test stablecoin, routes fee, credits Units  
- `withdraw(grossUnits)` — debits Units, routes fee, pays client net  
- `unitBalance(address)` — read Units  

**FeeCollector**

- `calculateFee(gross)` → `(fee, net)`  
- `collectAndRoute(token, payer, gross, netRecipient, flowType)`  

### 5.4 Out of scope (stub)

- KYC / AML  
- Real GBP / FPS  
- Safeguarding bank execution  
- Live asset sales / rebalance execution  
- GBIT minting  
- Mainnet deployment as consumer launch  
- Implied FCA authorisation  

### 5.5 Success criteria (Sepolia demo)

1. Test wallet approves test stablecoin to `FeeCollector` or stub flow  
2. **Deposit** £10,000 notional → **£50** fee balance in `TreasuryManagerV2` → **£9,950** Units credited  
3. Call `TreasuryManagerV2.distributeFees(token)` → 5-wallet split verified  
4. **Withdraw** £10,000 notional Units → **£50** fee to treasury → **£9,950** net to wallet  
5. Events emitted for audit trail (`FeeCollected`, deposit/withdraw)  
6. Demo labelled **“Sepolia infrastructure prototype”** in all materials  

**Validation:** `npm run validate:blueprint-demo` (local/hardhat) · `npm run test -- test/blueprint`

---

## 6. Door C — Vesting factory design summary

### 6.1 `VestingFactory`

| Rule | Detail |
|------|--------|
| **Deploy** | One isolated `GoldbitGrantVestingVault` per beneficiary |
| **Funding** | GBIT `transferFrom` growth reserve in **same transaction** as vault creation |
| **Cliff** | 365 days — `startTimestamp = now + 365 days` |
| **Vest** | 4-year linear after cliff (`duration = 4 × 365 days`) |
| **Claim** | Beneficiary calls `release(GBIT)` on OpenZeppelin vesting wallet |
| **Immutability** | Schedule fixed at deploy — **no owner edit post-deploy** |
| **Cap** | Factory tracks `totalGranted ≤ 3,500,000 GBIT` |
| **Excluded** | No USDC buyback, no redemption, no equity linkage |

### 6.2 Module relationships

| Module | Responsibility |
|--------|----------------|
| `TreasuryManagerV2` | Corporate **fee** splits (50 BPS flows) |
| `RulesEngineV2` | Algorithmic **risk rule states** (not client cash-out) |
| `RewardsManagerV2` | **Ongoing loyalty accrual** from pre-funded pool |
| `VestingFactory` | **One-off strategic GBIT grants** from growth reserve |
| `ClientPoolLedgerStub` | **Door B fee demo** (not production client ledger) |

---

## 7. Roadmap — Phases 0–5

| Phase | Deliverable | Status |
|-------|-------------|--------|
| **0** | This blueprint + counsel skim of Doors / fees / Door B policy | **This document** |
| **1** | Manual redemption drill + Sepolia stub demo (`FeeCollector` + `ClientPoolLedgerStub`) | Engineering |
| **2** | `VestingFactory` deploy + allocation register | Post blueprint lock |
| **3** | Safeguarding partners + minimal app (deposit / balance / withdraw) | Post-funding |
| **4** | External audit + FCA gateway materials (PASS follow-up as applicable) | 2026–2027 |
| **5** | Authorised UK consumer pilot (if in scope) | Post-authorisation |

**No mainnet consumer launch** until `MAINNET_GO_LIVE_CRITERIA.md` and counsel clearance.

---

## 8. Glossary

| Term | Definition |
|------|------------|
| **Goldbit Units** | Door B client pool instrument (not GBIT) |
| **GBIT** | Fixed-supply project token (10M max) |
| **Shares** | Door A ordinary equity in Goldbit Ltd |
| **BPS** | Basis points — 100 BPS = 1% |
| **NAV** | Net asset value per unit / pool |
| **Friction** | Modelled execution cost in backtest (~0.5%/0.8%) — not treasury revenue |
| **Stub** | Sepolia prototype — not live UK product |

---

## 9. How to use this document

| Audience | Use |
|----------|-----|
| **Investor deck** | Appendix: Three Doors + fee £10k example + Phase roadmap |
| **FCA PASS / gateway** | Supporting architecture — with counsel review; not a filing alone |
| **Internal engineering** | Canonical pre-implementation lock before contract changes |
| **External briefings (investors, partners, events)** | Three Doors one-liner; do not claim live app |

---

## 10. Canonical cross-references

| Document | Path |
|----------|------|
| Cash-out letter series | `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` |
| Operations reference | `docs/regulatory/GOLDBIT_PROTOCOL_OPERATIONS_REFERENCE.md` |
| Token custody plan | `docs/governance/TOKEN_CUSTODY_PLAN.md` |
| Sepolia manifest | `deployments/sepolia-v2/addresses.json` |
| Redemption runbook | `docs/runbooks/REDEMPTION_OPERATIONS_RUNBOOK.md` |

---

## Approval block

| Role | Name | Date | Sign-off |
|------|------|------|----------|
| Founder | Ali Niazi | | ☐ |
| UK counsel | TBD | | ☐ |

**Next review:** After counsel skim or material model change.

---

*v1.0 Pre-Implementation Lock — Goldbit Ltd — Not FCA-authorised — Sepolia prototype ≠ live UK consumer-facing service.*
