# Goldbit — Liquidity & Redemption Architecture (FCA / Investor)

**Version:** 1.0  
**Date:** 4 July 2026  
**Status:** Designed and coded (Sepolia deploy after audit tranche)  
**Audience:** FCA PASS · UK counsel · investors · platform partners  

---

## Executive summary

Goldbit provides **two clear cash-out paths** — one for **company equity investors**, one for **future platform clients**. Both are **designed, documented, and partially implemented on-chain**. Any UK consumer launch would follow counsel perimeter confirmation, external audit, and — if required — safeguarding partners and regulatory permissions — not before.

**Designed future client model (not live; not authorised):**

> Deposit via the **Goldbit app** → hold **Goldbit Units** (pro-rata client pool) → withdraw **any time** via **instant USDC/cash buffer (up to 25%)** plus **standard settlement (same business day, max 24h SLA)** to your **UK bank account or wallet**.

---

## 1. Who exits how — definitive table

| Person | What they own | Platform | How they cash out | When live |
|--------|---------------|----------|-------------------|-----------|
| **Equity investor** | Ordinary shares in **Goldbit Ltd** | Private markets (SeedLegals / broker / direct) | Share sale, buyback, acquisition, IPO | Standard company law — **parallel to protocol launch** |
| **Platform client** | **Goldbit Units** (client pool shares) | **Goldbit app** (iOS / web) | In-app **Withdraw** → instant + standard legs | **Phase 2** — post audit + FCA gateway |
| **GBIT holder** | Project token (ERC-20) | External exchange / OTC (if listed) | Sell GBIT to counterparty | Separate from client product; **not** basket redemption |

**Critical:** Goldbit Units ≠ GBIT tokens ≠ company shares.

---

## 2. Client journey — money in and money out

### 2.1 Money in (subscription)

```text
Client (KYC/AML cleared)
    │
    ▼
Goldbit App ──► FCA-authorised payment partner
    │
    ├── GBP: Open Banking / FPS / card
    │         └──► Segregated safeguarding account (UK bank)
    │
    └── Crypto: Authorised exchange / custodian
              └──► Segregated client asset wallet
    │
    ▼
Custodian confirms receipt ──► ClientShareLedgerV1.mintShares(client, units)
    │
    └── NAV per unit published daily (navPublisher role)
```

### 2.2 Money out (redemption) — **any time**

```text
Client taps "Withdraw" in Goldbit App
    │
    ▼
RedemptionManagerV1.requestRedemption(shares)
    │
    ├── INSTANT LEG (target: minutes)
    │     Up to 25% of value from on-chain USDC/cash buffer
    │     └──► USDC to client wallet OR converted to GBP via payment partner (FPS)
    │
    └── STANDARD LEG (SLA: same business day, max 24h)
          Remaining value
          └──► Settlement operator sells pro-rata sleeve assets
          └──► GBP FPS to nominated UK bank OR USDC to wallet
          └──► fulfillStandardRedemption() burns client units
```

### 2.3 What the client sees

| Withdraw size | Instant (≤25%) | Standard (≥75%) | Total SLA |
|---------------|----------------|-----------------|-----------|
| £1,000 | Up to £250 in ~15 min | £750 by end of business day | Same day |
| £10,000 | Up to £2,500 instant | £7,500 standard leg | Same day |
| Full exit | Partial instant + remainder queued | Always available — **not gated by lock-up** | Max 24h |

*SLAs are design targets subject to counsel, payment partner contracts, and FCA rules on client money.*

---

## 3. Platform stack

| Layer | Component | Role |
|-------|-----------|------|
| **Customer** | Goldbit iOS / web app | KYC, deposit, portfolio view, withdraw |
| **Regulated** | Goldbit Ltd (authorised entity) | Client relationship, financial promotions |
| **Safeguarding** | FCA-authorised bank / EMI partner | Segregated client GBP |
| **Custody** | FCA-authorised crypto custodian | Segregated client digital assets |
| **Execution** | Authorised broker / OTC | Sleeve trades when rebalancing |
| **On-chain** | `ClientShareLedgerV1` | Transparent unit accounting |
| **On-chain** | `RedemptionManagerV1` | Instant buffer + redemption queue |
| **On-chain** | Existing V2 stack | Risk rules, oracle, emergency pause |
| **Payments** | FPS / Open Banking API | GBP to client bank on withdrawal |

**Public testnet today:** V2 rules stack live on Sepolia. Liquidity modules **coded and tested locally** — Sepolia deploy in post-funding Phase 2 (after audit kickoff).

---

## 4. On-chain modules (implemented)

| Contract | Path | Purpose |
|----------|------|---------|
| `ClientShareLedgerV1` | `contracts/liquidity/ClientShareLedgerV1.sol` | Client unit mint/burn, NAV per share |
| `RedemptionManagerV1` | `contracts/liquidity/RedemptionManagerV1.sol` | Instant 25% + standard queue + SLA deadline |
| `EmergencyController` | existing | Blocks **new** requests on pause; **fulfilment continues** |

**Tests:** `test/liquidity/RedemptionFlow.test.js`  
**Run:** `npx hardhat test test/liquidity/RedemptionFlow.test.js`

---

## 5. Emergency and safeguarding behaviour

| Scenario | New deposits | New redemptions | In-flight redemptions | Client assets |
|----------|--------------|-----------------|----------------------|---------------|
| Normal | Yes | Yes | Processing | Segregated at partner |
| Global pause (7% market stress) | Paused | **Blocked** | **Fulfilled** | Still segregated — **returnable** |
| Incident review | Paused | Blocked | Fulfilled | Ops + counsel review |

**FCA point:** Client money remains in **safeguarded accounts** at authorised partners. Pause stops **new risk** — it does **not** trap client money. Queued redemptions complete.

This mirrors the 25% **cash sleeve** in the mandate — always liquid for instant leg.

---

## 6. Equity investors — separate path

Equity investors in **Goldbit Ltd** (£2.5M / 5%) exit through **normal private company mechanics**:

| Exit route | Mechanism |
|------------|-----------|
| Secondary sale | Transfer shares per SHA / articles |
| Strategic acquisition | Company sale event |
| IPO / public listing | Future option |
| Company buyback | Board-approved |

**No smart contract** is required for equity exit. Investor updates and cap table via **SeedLegals / Companies House**.

---

## 7. GBIT token — separate from client product

GBIT is the **project token** (loyalty, ecosystem, governance direction). It is **not** the client withdrawal instrument.

| Question | Answer |
|----------|--------|
| Redeem GBIT for basket? | **No** |
| Client product units? | **Goldbit Units** on `ClientShareLedgerV1` |
| GBIT liquidity | Future CEX/DEX programmes — separate legal review |

---

## 8. FCA gateway — what we will file

| FCA topic | Goldbit answer |
|-----------|----------------|
| Client money | Segregated safeguarding accounts — partner TBD with counsel |
| Custody | Authorised crypto custodian — client assets separate from house |
| Redemption policy | Instant 25% + standard 24h SLA — on-chain queue + ops runbook |
| Fair value | Daily NAV publication — `updateNavPerShare` + audit trail |
| Stress / pause | `EmergencyController` — new activity paused, client return path preserved |
| Financial promotions | App copy and risk warnings — legal sign-off pre-launch |

---

## 9. Implementation roadmap

| Phase | Deliverable | Timing (post-funding) |
|-------|-------------|----------------------|
| **Now** | Architecture doc + contracts + tests | ✅ Complete |
| **Phase 1** | Audit V2 + liquidity modules | Weeks 2–12 |
| **Phase 2** | Sepolia deploy liquidity stack + app integration | Weeks 10–16 |
| **Phase 3** | Safeguarding + custodian partner live | Weeks 12–18 |
| **Phase 4** | FCA gateway application with redemption policy | September 2026 – February 2027 window |
| **Phase 5** | UK consumer pilot (limited) | Post-authorisation |

---

## 10. Investor / FCA one-liner

> “Coded in RedemptionManagerV1 for a future model. External audit is planned before any mainnet/client launch. Operation would only follow the regulatory path counsel confirms — not live today. In that design, clients would deposit into segregated safeguarding, hold Goldbit Units, and withdraw with up to 25% instant from a cash buffer and the rest same-day settlement. Equity investors exit through normal company share mechanics — separate from the client product.”

---

*Cross-ref: `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` · `docs/runbooks/REDEMPTION_OPERATIONS_RUNBOOK.md`*
