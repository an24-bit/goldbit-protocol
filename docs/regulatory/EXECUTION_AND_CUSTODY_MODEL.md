# Goldbit — Execution & Custody Model (Design)

**Version:** 1.0 | **Date:** 7 July 2026
**Status:** Design document — describes the intended model. Not yet built or deployed.
**Network today:** Sepolia testnet only. **Mainnet:** not deployed.
**Disclaimer:** Technical and business design summary. Not legal advice.

---

## 1. One-line summary

Goldbit is a **smart rebalancing rules system**, not a money custodian.

The on-chain code **watches prices and decides** when a sleeve should move to safety and when it should return. **Goldbit Ltd does not hold user or client money.** If and when those decisions ever move real assets, the movement happens through a **regulated custody/execution partner** — never inside a Goldbit smart contract holding customer funds.

This document records that decision (called **Route B — hybrid**) and why it is the preferred design choice for Goldbit’s current stage.

---

## 2. What this protects

The rebalancing rules exist to protect three groups, honestly and transparently:

| Who | How the rules protect them |
|-----|----------------------------|
| **Retail token users** | A clear, published, automatic risk rule (7% safety exit, hurdle re-entry) applied the same way every time — no hidden discretion. |
| **Equity investors in Goldbit Ltd** | The company's strategy is fixed in code and testable, not dependent on one person's daily judgement. |
| **The business itself** | Non-discretionary rules reduce operational and conduct risk, and are auditable by regulators and third parties. |

Protection comes from **transparency and automation of the rules** — not from Goldbit holding anyone's assets.

---

## 3. What is TRUE today (aligned with FCA PASS response)

This section matches, word for word in substance, the PASS Supplemental Response sent to the FCA on 7 July 2026.

- Goldbit Ltd **does not hold user or client money**.
- On-chain contracts **do not custody** user fiat, crypto, or portfolio assets.
- On-chain contracts **do not execute trades** — `RulesEngineV2` produces **state signals only**; `AllocationEngineV2` produces **planning deltas only**.
- Users hold **GBIT in their own wallet** (self-custody) and trade on **third-party web3 platforms**. Goldbit is not in the middle of those trades.
- Equity investment is **off-chain company shares**, fully separate from GBIT.
- There is **no `AssetVault` on testnet**, **no trade execution layer**, **no fiat rails**, and **no mainnet**.

**In short:** today the "operational layer for asset movement" is the **rules logic** — the brain. The **hands** (custody and trade execution) do not exist in Goldbit's contracts, by design.

---

## 4. The two possible routes (and why we chose B)

When Goldbit eventually needs the rules to move real assets, there are two architectural routes.

### Route A — Fully on-chain custody (rejected for now)

A Goldbit smart contract would hold real tokens and swap them on a DEX automatically.

**Why we are NOT doing this now:**

- It would mean **Goldbit contracts holding client assets** — the exact activity that requires authorisation and safeguarding permissions we do not yet hold.
- An unaudited contract holding real money is a **single point of catastrophic failure** (one bug = total loss).
- It is a **poor safeguarding story** for the FCA ("held by our smart contract").
- It requires a **completed security audit** (£30k–£100k+) before it could responsibly hold value.

Route A remains a possible **long-term** direction — but only **post-authorisation, post-audit, and well-funded**.

### Route B — Hybrid: rules on-chain, custody with a regulated partner (CHOSEN)

The transparent risk rules stay on-chain. When a rule fires, the actual buying/selling and asset custody are handled by a **regulated custody/execution partner** — a firm already licensed, insured, and built for holding client assets.

**Why this is the right choice for Goldbit today:**

| Reason | Detail |
|--------|--------|
| **Matches the FCA position** | "Transparent automatic rules on-chain; custody with a regulated partner" is a clear, familiar safeguarding story. |
| **We are not yet authorised** | Route B does not require Goldbit to custody client money before it has permission to. |
| **No audit dependency to start** | The risky money-moving code is not ours to write or audit; the partner already operates it. |
| **Solo-founder realistic** | Leans on partners who do custody for a living, rather than months of specialist contract work. |
| **Keeps the innovation** | The genuinely novel part — transparent, non-discretionary rules — stays fully on-chain and visible. |

---

## 5. Route B — how it would work (design)

```mermaid
flowchart TD
    subgraph onchain [On-chain — Goldbit code, PUBLIC and TRANSPARENT]
        O[OracleManagerV2\nvalidated prices]
        R[RulesEngineV2\n7% safety exit / recovery signals]
        A[AllocationEngineV2\ntarget weights + rebalance plan]
    end

    subgraph bridge [Signal layer — read-only]
        K[Keeper / operator\nreads on-chain signals]
    end

    subgraph regulated [Off-chain — REGULATED custody / execution partner]
        C[Licensed custodian\nholds the assets]
        X[Executes trades\nsell sleeve to cash / cash to sleeve]
        REP[Reports fills back]
    end

    O --> R --> K
    A --> K
    K -->|instruction: exit BTC sleeve| X
    X --> C
    C --> REP
    REP -.->|status only| K

    style onchain fill:#eef7ee
    style regulated fill:#eef2fb
```

**Step by step:**

1. **On-chain rules decide** — `RulesEngineV2` detects a 7% drawdown and sets the sleeve to `SAFETY_EXIT` (or clears the hurdle and signals recovery). This is public and automatic.
2. **A read-only signal is observed** — the keeper/operator reads the on-chain state. It does **not** hold or move money.
3. **A regulated partner executes** — the licensed custodian/broker performs the actual sale of the sleeve asset into cash (or the reverse), under their own regulated controls.
4. **Custody stays with the partner** — client assets are held by the regulated custodian throughout, never by a Goldbit contract.
5. **Fills are reported back** — for transparency and record-keeping.

**Key point:** Goldbit provides the **rules and the signals**. A regulated third party provides the **custody and the execution**. The two are deliberately separated.

---

## 6. What would need to be built (later, not now)

None of this is required for PASS. Listed here only so the roadmap is honest.

| Building block | Owner | When |
|----------------|-------|------|
| Custody/execution partner selection & contract | Goldbit (business) + counsel | Pre-launch, post-authorisation |
| Signal-to-instruction adapter (read on-chain state → partner API) | Goldbit (off-chain software) | Post partner selection |
| Reconciliation & reporting (fills, balances, audit trail) | Goldbit + partner | Post partner selection |
| Any on-chain custody (Route A) | Goldbit | Only if ever chosen, post-audit |

---

## 7. Explicit non-goals (what Goldbit will NOT do under this model)

- Goldbit will **not** hold user fiat or crypto in its own contracts or accounts.
- Goldbit will **not** run a crypto exchange.
- Goldbit will **not** act as discretionary fund manager.
- Goldbit smart contracts will **not** automatically move client money on a drawdown signal.
- Goldbit will **not** launch any of this to UK retail before authorisation, audit, and legal sign-off.

---

## 8. Alignment check

| Claim in this document | Source it matches |
|------------------------|-------------------|
| Goldbit does not hold user money | PASS Supplemental Response §1, §5; Operations Reference §1, §9 |
| Rules produce signals, not trades | Operations Reference §3; `RulesEngineV2` (state only) |
| No `AssetVault` / execution / custody on testnet | Operations Reference §7; this repo (not deployed) |
| Users self-custody + trade on third-party web3 | PASS Supplemental Response §1 Part B/C |
| Equity is off-chain, separate from GBIT | PASS Supplemental Response §1 Flow 1 |

---

*This document describes intended design only. Nothing here is live. Custody and execution remain with regulated partners under the chosen model; Goldbit operates the transparent rules layer.*
