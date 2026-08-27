# Goldbit — Third-Party Overview

**For:** FCA, investors, lawyers, partners, media  
**Version:** 1.2 · 19 June 2026  
**Contact:** Ali Niazi, Founder · gulf947@googlemail.com · 07886 615071  
**Public site:** https://goldbitlandingpage.netlify.app  

**Disclaimer:** Plain-English summary for external readers. Not legal advice. Not FCA approval. Testnet only — not a live UK consumer product.

---

## 1. What Goldbit is

Goldbit is a **rules-based digital asset protocol** in development. The design applies a fixed multi-asset mandate with automated risk rules: when one sleeve breaches a drawdown limit, that slice moves to cash safety; when recovery conditions are met, weights reset to the target mandate.

**Today:** Ethereum **Sepolia testnet** only. **Not** FCA-authorised. **Not** mainnet. **Not** a live UK retail offering.

---

## 2. The mandate (target weights)

| Sleeve | Target weight |
|--------|---------------|
| Gold | 25% |
| Bonds / treasury-style | 25% |
| Cash safety | 25% |
| Bitcoin + Ethereum | 15% |
| Silver + platinum | 10% |

These are **planning targets** on testnet. The protocol does **not** custody the underlying assets today. GBIT is **not** backed by physical gold or other reserves.

---

## 3. The 7% safety rule — cutting risk on dips

When a sleeve’s validated price falls **7% or more** below its recent peak while held, the protocol moves that sleeve to **cash safety**.

**Important clarifications:**

- This response is intended to be **prompt** when the rule fires. It is **not** delayed by a 48-hour governance waiting period.  
- On testnet, the protocol records the rule outcome on-chain. **Moving real assets** at banks, brokers, or exchanges would be a separate operational layer not yet launched for consumers.  
- The 7% rule applies to **one sleeve at a time**, not a guarantee that the whole portfolio cannot fall further.

---

## 4. The recovery rule — re-entry when price clears the hurdle

After a sleeve has been moved to safety, Goldbit returns toward the mandate when **validated price clears the reentry hurdle** — the **all-time high recorded at safety exit**.

**Same rule in:**

- The **historical backtest** on the public website (illustrative simulation)  
- The **Sepolia testnet contracts** (RulesEngineV2 + RecoveryCoordinatorV2)

**Process on testnet:**

1. Keeper submits a price assessment when the sleeve is in recovery monitoring  
2. Oracle health and price tolerance checks must pass  
3. When price is **above** the hurdle, recovery is approved and the sleeve returns to active status  

There is **no** EMA trend gate, volatility gate, or seven-day waiting period on recovery in the current protocol version.

**Philosophy:** exit quickly on breach; re-enter when price clears the hurdle that was set at exit.

The **48-hour governance timelock** applies to **configuration changes** (weights, feeds, treasury routing) — **not** to the 7% safety exit or hurdle-based recovery.

---

## 5. Governance and the 48-hour delay — what it actually covers

Goldbit Phase 1 uses **founder-controlled governance** with a **48-hour timelock**. This means:

- Important **configuration changes** (for example target weights, operational wallet addresses, price feed settings) follow a propose → approve → **wait 48 hours** → execute process.  
- This delay is a **brake on changing the protocol’s settings**, not on applying risk rules when markets move.  
- There is **no community token vote** in Phase 1. Marketing must not describe Goldbit as a decentralised DAO today.

Anyone describing Goldbit should state clearly that **Phase 1 is centrally administered**, with a short on-chain delay before configuration changes take effect.

---

## 6. What Goldbit does not do today

Readers should understand these limits:

| Topic | Position |
|-------|----------|
| Custody of client money or crypto | **No** |
| Live UK retail offering | **No** |
| FCA authorisation | **No** |
| Automated trade execution | **No** |
| GBIT backed by physical assets | **No** |
| Guaranteed returns | **No** |
| External smart-contract audit completed | **No** (planned) |

---

## 7. The website, chart, and simulations

The public website includes a **historical simulation** using public market proxies. It illustrates how the mandate and 7% rule **might have behaved** over past data.

**What aligns with the protocol design:** mandate weights (25/25/25/15/10), the 7% trailing drawdown concept, cash safety on breach, and **hurdle-based recovery** — the same rule on chart and Sepolia.

**What readers must not assume:** the chart is **not** live audited performance, **not** FCA-verified, and **not** executed by the testnet contracts on each page view. The live dashboard index is an **illustrative** weighted price display, not a regulated net asset value.

Small **modelled frictions** in the simulation (roughly 0.8% on safety moves, 0.5% on mandate resets) represent assumed real-world costs in the model. They are not automatically charged on-chain today.

The backtest uses **monthly historical proxies**; Sepolia uses **live oracle feeds** and keeper assessments — same **rules**, different execution environment.

---

## 8. UK regulatory position

Goldbit contacted FCA Innovation Pathways and was directed to the **upcoming FSMA cryptoasset regime**. The FCA confirmed they are **not accepting new cryptoasset Innovation Pathways applications** and that firms should use formal preparation routes.

Goldbit’s intended UK engagement is:

- **FCA Pre-Application Support (PASS)** — optional pre-application meeting  
- **FSMA authorisation gateway** (if counsel confirms the business is in scope) — application window late 2026  

This preparation **does not** constitute FCA approval. Goldbit makes **no** claim of sandbox participation or regulatory endorsement.

---

## 9. Sepolia testnet (public verification)

**Network:** Ethereum Sepolia · **Chain ID:** 11155111 · **Explorer:** https://sepolia.etherscan.io/  
**Redeployed:** 19 June 2026 (recovery rule aligned with landing page)

| Contract | Address |
|----------|---------|
| GBIT token | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |
| RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` |
| GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` |
| OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |

Full manifest: `goldbit-platform/deployments/sepolia-v2/addresses.json`

**Validation (June 2026):** STEP 47 protocol validate PASS · STEP 48 end-to-end validate PASS · 284 automated tests passing.

---

## 10. Summary honesty lines

- **Not FCA-authorised**  
- **Not asset-backed**  
- **Not a promise of returns**  
- **Testnet validates rules — not a live product**  
- **Website chart is illustrative — not wired to contracts on each page load**

---

**Ali Niazi** · Founder, Goldbit · gulf947@googlemail.com · 07886 615071
