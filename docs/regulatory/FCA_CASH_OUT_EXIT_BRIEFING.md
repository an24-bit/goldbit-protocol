# FCA Cash-Out & Exit Briefing

**Document type:** Regulatory briefing — cash-out, exit, and liquidity  
**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0  
**Date:** 5 July 2026  
**Author:** Ali Niazi, Founder  
**Audience:** FCA PASS · FSMA gateway · UK compliance counsel  
**Status:** Pre-authorisation design — **no UK consumer product live today**

---

## Disclaimer

This briefing describes **designed and partially implemented** exit paths. It is **not** legal advice, **not** FCA approval, and **not** a financial promotion. Goldbit Ltd holds **no FCA authorisation** today. All client-facing SLAs are **design targets** subject to counsel, safeguarding partner contracts, and gateway conditions.

---

## 1. Executive answer (read this first at the meeting)

Goldbit operates **three separate exit paths**. They must **never be merged** in client communications or product design.

| Door | Who | What they hold | How they cash out |
|------|-----|----------------|-------------------|
| **A — Equity** | Company investors | Ordinary shares in **Goldbit Ltd** | Off-chain: secondary sale, acquisition, IPO, buyback (SHA / company law) |
| **B — Client** | Future platform users | **Goldbit Units** (client pool — not GBIT, not shares) | **Goldbit app** → Withdraw → instant buffer (≤25%) + standard leg (same business day, max 24h SLA) → UK bank or wallet |
| **C — GBIT grant** | Strategic partners | **GBIT** (fixed supply token) | Vesting schedule → **open market only** — no protocol buyback, no basket redemption |

**What is live today:** Ethereum **Sepolia testnet** infrastructure only — risk rules, treasury fee routing, and a **fee stub** proving 0.5% deposit/withdraw plumbing. **No UK retail clients. No safeguarding partner live. No live GBP rails.**

**What is coded and tested (not yet on Sepolia):** Full client redemption modules (`ClientShareLedgerV1`, `RedemptionManagerV1`) with integration tests passing.

**What requires FCA authorisation (Step 10):** Live Door B consumer app, client money safeguarding, and operational redemption under FCA rules.

---

## 2. Door B — Platform users (the FCA’s main question)

### 2.1 What the client owns

- **Goldbit Units** — pro-rata interests in the **client pool**  
- **Not** GBIT tokens  
- **Not** company shares  
- **Not** direct ownership of gold, BTC, or bonds on-chain  

### 2.2 Money in (subscription)

1. Client completes **KYC/AML** in the Goldbit app  
2. Client pays **GBP** (Open Banking / FPS) or crypto via **FCA-authorised partners**  
3. Funds held in **segregated safeguarding** — not Goldbit house money  
4. Custodian credits **Goldbit Units** on `ClientShareLedgerV1`  
5. **NAV per unit** published daily (`updateNavPerShare`)  
6. **Corporate deposit fee:** 50 BPS (0.5%) → `TreasuryManagerV2` → five-wallet treasury split  

### 2.3 Money out (redemption) — any time, no lock-up

1. Client taps **Withdraw** in the app  
2. On-chain: `RedemptionManagerV1.requestRedemption(shares)`  
3. **Instant leg (design target ≤25% of gross NAV):** paid from USDC/cash buffer — target ~15 minutes to wallet or GBP via payment partner  
4. **Standard leg (remainder):** settlement operator sells pro-rata pool assets → pays client → `fulfillStandardRedemption` → units burned — **same business day, max 24h SLA**  
5. **Corporate withdrawal fee:** 50 BPS on gross withdrawal → treasury (same routing as deposit fee)  

**Example — £10,000 withdrawal**

| Leg | Amount | Timing (design target) |
|-----|--------|------------------------|
| Instant (≤25%) | Up to £2,500 | ~15 minutes |
| Standard | £7,500 | Same business day |
| Corporate fee (50 BPS on gross) | £50 | Deducted per fee schedule |

### 2.4 Where withdrawal money comes from (and does not come from)

| Source | Permitted for client withdrawal? |
|--------|----------------------------------|
| Client pool assets + liquid buffer sleeve | **Yes** |
| Goldbit Ltd equity / fundraise proceeds | **No** |
| GBIT treasury / growth reserve | **No** |
| New investor deposits | Operational offset only — **not a guarantee** |

### 2.5 Emergency pause — clients can still get paid

When `EmergencyController` is not NORMAL (e.g. market stress / 7% sleeve rule):

| State | New deposits | New withdrawal requests | Pending / in-flight redemptions | Client assets |
|-------|--------------|-------------------------|--------------------------------|---------------|
| **NORMAL** | Yes | Yes | Processing | Segregated at partner |
| **PAUSED** | Blocked | Blocked | **Must complete** | Still segregated — **returnable** |

**FCA point:** Pause stops **new risk**. It does **not** trap client money. Queued redemptions fulfil.

### 2.6 “Safety exit” vs client cash-out

The **7% sleeve drawdown rule** (`RulesEngineV2`) is a **portfolio risk signal** — it moves mandate sleeves toward cash to protect the pool. It is **separate** from a client pressing **Withdraw**. Client cash-out always flows through `RedemptionManagerV1`.

---

## 3. Door A — Equity investors (company funding)

| Field | Detail |
|-------|--------|
| Instrument | **Ordinary shares** in Goldbit Ltd |
| Current fundraise | **£2,500,000 for 5%** equity |
| Platform | Private markets — SeedLegals, broker, direct |
| Exit routes | Secondary transfer (SHA), strategic acquisition, IPO, board-approved buyback |
| On-chain component | **None** — cap table and Companies House |
| Relation to client app | **Separate** — equity investors do **not** withdraw via the Goldbit app |

**Investor line:** *“You are buying company equity. Exit is a company share event — not a protocol withdrawal button.”*

---

## 4. Door C — GBIT strategic grants

| Field | Detail |
|-------|--------|
| Token | GBIT — **10,000,000 fixed supply**, minted once, no further mint |
| Source for grants | Growth reserve — cumulative cap **≤ 3,500,000 GBIT** |
| Vesting | 1-year cliff + 4-year linear (`VestingFactory` / `GoldbitGrantVestingVault`) |
| Exit / liquidity | **Open market only** after vesting |
| Excluded | No USDC buyback, no basket redemption, no protocol backstop |
| Grants deployed today | **Zero** — factory on Sepolia; no grants created until legal letters ready |

GBIT is **not** the client withdrawal instrument and is **not** redeemable for the portfolio basket.

---

## 5. Fee schedule (Door B — transparent)

| Fee | Rate | When | Recipient |
|-----|------|------|-----------|
| Corporate deposit fee | **50 BPS (0.5%)** | On client deposit | `TreasuryManagerV2` → ops / dev / emergency / insurance / growth |
| Corporate withdrawal fee | **50 BPS (0.5%)** | On client withdrawal | Same |
| Execution friction (~0.5% / ~0.8%) | Simulation only | Pool rebalance / safety events | **Not** corporate profit — NAV model |

**£10,000 round-trip (honest maths on net units):** deposit fee £50 → £9,950 units credited → withdraw fee £49.75 on net → **£99.75** total platform fees (not £100).

---

## 6. What is built — evidence map

| Component | Status | Evidence |
|-----------|--------|----------|
| Architecture & policy docs | ✅ Complete | This pack + Letter Part 07 + Liquidity Architecture |
| `ClientShareLedgerV1` + `RedemptionManagerV1` | ✅ Coded + tested | `test/liquidity/RedemptionFlow.test.js` — passing |
| `FeeCollector` + `ClientPoolLedgerStub` | ✅ Deployed Sepolia | Fee routing proven on-chain |
| `VestingFactory` | ✅ Deployed Sepolia | Cap enforced; 0 grants |
| Core V2 (rules, oracle, treasury, pause) | ✅ Sepolia + Etherscan verified | 14/14 contracts |
| Safeguarding / EMI partner | ❌ Not contracted | Post-funding + gateway |
| Consumer app (GBP rails) | ❌ Not live | Post-authorisation |
| External smart-contract audit | ❌ Not completed | Package ready — engagement post-funding |

**Sepolia fee proof (live):**

| Contract | Address |
|----------|---------|
| FeeCollector | `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` |
| ClientPoolLedgerStub | `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053` |
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |

Explorer: https://sepolia.etherscan.io/

---

## 7. FCA gateway — topics we will demonstrate

| FCA topic | Goldbit answer |
|-----------|----------------|
| Client money | Segregated safeguarding at FCA-authorised bank / EMI (partner TBD with counsel) |
| Custody | FCA-authorised crypto custodian — client assets separate from house |
| Redemption policy | Instant ≤25% + standard 24h SLA — `RedemptionManagerV1` + ops runbook |
| Fair value | Daily NAV — `updateNavPerShare` + audit trail |
| Stress / pause | New activity paused; **client return path preserved** |
| Financial promotions | App copy and risk warnings — legal sign-off pre-launch |
| Three Doors separation | Equity / Units / GBIT — documented and enforced in architecture |

**Gateway window:** 30 September 2026 – 28 February 2027

---

## 8. Implementation roadmap (post-authorisation path)

| Phase | Deliverable | Timing |
|-------|-------------|--------|
| **Now** | Architecture + contracts + tests + Sepolia fee stub | ✅ Complete |
| **Phase 1** | External audit (V2 + liquidity modules) | Post-funding |
| **Phase 2** | Sepolia deploy full liquidity stack + app integration | Post-audit kickoff |
| **Phase 3** | Safeguarding + custodian partner live | Parallel with gateway prep |
| **Phase 4** | FSMA gateway application with redemption policy | September 2026 – February 2027 |
| **Phase 5** | UK consumer pilot (limited scope) | **Only after counsel confirms path and any required permissions** |

---

## 9. Speaking script (60 seconds)

> “Goldbit has three separate exit paths that we never merge. **Equity investors** hold ordinary shares in Goldbit Ltd and exit through normal private company routes — secondary, acquisition, or IPO. **Platform clients**, in the designed future model, would hold Goldbit Units, not GBIT and not shares. They would withdraw through an app: up to twenty-five percent instant from a cash buffer, the remainder same business day to their UK bank — coded in our redemption contracts for a possible future client product, subject to counsel, partners, and any required permissions — not granted and not live today. **GBIT grants** for partners vest over time and exit on the open market only — no protocol buyback. Today we are on Sepolia testnet with fee routing proven on-chain. Client safeguarding and live GBP rails would follow only if a counsel-approved live path requires them. We have architecture documents, operational runbooks, and passing integration tests ready for your review.”

---

## 10. Supporting documents in this pack

| # | Document | Purpose |
|---|----------|---------|
| 01 | **This briefing** | FCA meeting master script |
| 02 | Three Doors Exit at a Glance | One-page reference |
| 03 | Liquidity & Redemption Architecture | Full technical design |
| 04 | Operational Letter Part 07 | Plain-English letter format |
| 05 | Redemption Operations Runbook | Daily ops + SLA + pause |
| 06 | 10/10 Blueprint (excerpt folder: full doc in parent pack) | Canonical architecture |

---

## Contact

**Ali Niazi** · Founder, Goldbit Ltd  
gulf947@googlemail.com · 07886 615071  

*Review with UK compliance counsel before filing or external circulation.*
