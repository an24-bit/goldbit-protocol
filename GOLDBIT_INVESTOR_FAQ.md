# Goldbit — Investor FAQ

**Version:** 1.1  
**Date:** 2026-06-04  
**Type:** Factual Q&A for investor outreach, accelerators, and FCA discussions  
**Basis:** STEP 47–58 outputs, locked tokenomics documentation, technical audit packages  
**Disclaimer:** Not legal advice. Not an investment recommendation or offer.

---

## What is Goldbit?

Goldbit is an Ethereum-based protocol centred on **GBIT**, a fixed-supply ERC-20 token capped at 10 million units. The protocol implements on-chain rules for portfolio risk management (drawdown limits, recovery monitoring, oracle failover), allocation target weights, treasury fee routing, loyalty rewards, founder-controlled governance with a 48-hour timelock, and a global emergency pause.

Goldbit is currently deployed on **Sepolia testnet only**. It is an **on-chain risk management and governance framework** — not a complete asset-management or trading system. Portfolio rebalance planning exists; trade execution and on-chain asset vaulting do not.

---

## Who created Goldbit?

Goldbit was conceived and is being developed by **Ali Niazi**.

The project originated from years of observing limitations in traditional investment access and the high volatility of cryptocurrency markets. The objective is to explore transparent, rules-based diversification and risk governance through verifiable on-chain logic — not opaque discretionary management and not guaranteed returns.

Goldbit is currently a **founder-led project** in Phase 1. There is no operational governance committee, board, or independent multisig signers. This is documented and intentional for the current development phase.

---

## Why has Goldbit not launched yet?

Goldbit has **not launched on mainnet** and has **no public retail product** today. This is deliberate — not an indication that testnet engineering is unfinished.

| Blocker | Status |
|---------|--------|
| External smart-contract audit | **Not performed** — package ready (STEP 50/51); engagement requires funding |
| Mainnet deployment | **Not started** — Sepolia testnet only |
| Mandatory go-live gates | **0 of 11 met** — see `MAINNET_GO_LIVE_CRITERIA.md` |
| Custody transfers (500K / 6M / 3.5M buckets) | **Not executed** — deployer holds ~100% GBIT |
| Hardware wallet migration | **Not executed** |
| Production monitoring | **Not implemented** |
| Published audit report | **None** |
| Legal / regulatory clearance for consumer launch | **Not completed** — outside engineering scope |
| Funding for audit, ops, and legal | **In preparation** — see `FUNDING_PLAN.md` |

Engineering validation on Sepolia is **complete** (STEP 47–53). Engineering is **frozen** at the STEP 52/53 baseline — no further protocol changes unless a confirmed defect is discovered. Launch is blocked by **audit, operational security, custody, funding, and go-live gates** — not by absence of testnet validation.

Testnet validation does **not** prove mainnet safety. A public launch would require completing the milestones in `POST_FUNDING_EXECUTION_ROADMAP.md` without introducing new roadmap phases.

---

## How is Goldbit different from traditional gold?

| Aspect | Traditional gold | Goldbit |
|--------|------------------|---------|
| Form | Physical bullion or allocated storage | Digital protocol token (GBIT) on Ethereum |
| Risk rules | Custodian or holder discretion | On-chain drawdown/recovery logic (testnet-validated) |
| Verification | Audit of custodian, storage receipts | Smart-contract code + validation reports |
| Gold exposure | Direct or indirect physical/linkage | Portfolio **target** includes 25% gold sleeve (PAXG) in allocation framework — **not held on-chain by protocol today** |

GBIT is **not** physical gold and does not represent a direct claim on gold bars held by the protocol contracts.

---

## How is Goldbit different from ETFs?

| Aspect | Gold / multi-asset ETF | Goldbit |
|--------|------------------------|---------|
| Structure | Regulated fund with authorised participant | Unregulated smart-contract protocol (pre-mainnet) |
| Holdings | Fund holds underlying assets | Protocol does **not** custody portfolio assets on-chain |
| Rules | Prospectus and fund manager policy | Encoded on-chain rules (pause, drawdown, recovery, oracle failover) |
| Transparency | Periodic disclosures | Contract logic and validation reports publicly documentable |
| Audit | Fund auditor | Smart-contract audit **prepared but not completed** |

Goldbit does not replace an ETF's regulated fund structure. It offers a different model: **programmable, verifiable risk rules** on a blockchain.

---

## How is Goldbit different from stablecoins?

| Aspect | Stablecoin (e.g. USDC) | Goldbit |
|--------|------------------------|---------|
| Purpose | Maintain fiat peg (~$1) | Protocol token for a multi-sleeve risk framework |
| Supply | Issuer-controlled mint/burn | Fixed 10M cap; no mint after deployment |
| Value driver | Reserve backing + redemption | Market pricing; **no protocol guarantee of peg or value** |
| Portfolio role | Cash/stable reserve sleeve (25% target) | GBIT is the protocol token — not the USDC sleeve itself |

GBIT is not designed as a stablecoin and is not pegged to any asset.

---

## How is Goldbit different from other crypto projects?

| Dimension | Typical crypto project | Goldbit (current state) |
|-----------|------------------------|-------------------------|
| Supply | Often inflationary or governance-minted | Fixed 10M — enforced on-chain |
| Risk management | Often absent or off-chain | Drawdown, safety exit, recovery monitor on-chain |
| Oracle design | Single feed common | Dual-feed failover (Chainlink + Pyth) — validated on testnet |
| Governance | DAO or anonymous admin | Phase 1 founder control — explicitly disclosed |
| Scope honesty | Often overstates capabilities | Documentation states execution layer, AssetVault, DAO are **not built** |
| Audit | Variable | Audit package ready; **audit not performed** |
| Mainnet | Many launch early | Mainnet **not deployed**; 0/11 go-live gates met |

Goldbit's differentiation is **verifiable on-chain risk logic with a fixed supply and explicit scope boundaries** — not decentralisation or mainnet readiness today.

---

## Why a fixed 10M supply?

The 10 million GBIT cap is a core protocol parameter:

| Reason | Detail |
|--------|--------|
| Predictability | No inflationary minting after deployment |
| Allocation planning | Supply divided into documented buckets: 500K / 6M / 3.5M |
| On-chain enforcement | `GoldbitToken.MAX_SUPPLY` — single constructor mint only |
| Alignment with documentation | Locked tokenomics reference across project materials |

The cap is **enforced on-chain**. How tokens are distributed across buckets is an **operational custody responsibility** — not enforced by vesting contracts today.

---

## Why founder-controlled governance in Phase 1?

Goldbit is a **founder-led project** with no operational governance committee, board, or independent multisig signers at this stage. Phase 1 founder control is **documented and intentional**:

| Factor | Detail |
|--------|--------|
| Operational reality | No staff, independent signers, or active DAO |
| Bootstrap efficiency | Single operator can configure oracles, rules, and treasury on testnet |
| Honest disclosure | Investors are told this is centralised — not decentralised finance |
| Future path | Phase 2 governance expansion is documented as optional future activation — not committed |

Gnosis Safes exist on Sepolia as **future migration infrastructure**; they are inactive. Presenting Goldbit as DAO-governed would be inaccurate.

---

## What testing has been completed?

| Category | Evidence |
|----------|----------|
| Unit and integration tests | **287 passing** |
| Code coverage | ~81% statements repo-wide |
| STEP 47 — Protocol validation (Sepolia) | **PASS** (warnings) |
| STEP 48 — End-to-end validation (Sepolia) | **PASS** |
| STEP 49 — Pre-audit readiness | **PASS** (warnings) |
| STEP 52 — Hardening (accrual caps, executor paths) | **PASS** |
| STEP 53 — Sepolia bytecode alignment | **PASS** |
| Time-warp tests | 48-hour timelock, 7-day recovery (local) |

Validated on testnet: emergency pause, oracle failover (BTC/ETH/USDC), drawdown/recovery state machine, treasury distribution, rewards claims, governance create/approve/cancel.

**Not validated live on Sepolia:** full 48-hour timelock execution, 7-day recovery reset to NORMAL (proven locally only).

---

## Has Goldbit been audited?

**No.** An external smart-contract security audit has **not been performed**.

| Status | Detail |
|--------|--------|
| Audit package | Complete (STEP 50/51) — architecture, threat model, tokenomics disclosure |
| Engagement | Not started — requires funding |
| Published report | None |
| Remediation | N/A until audit completes |

Funding is intended to engage a third-party firm. Audit completion is a **mandatory mainnet go-live gate** (GL-01).

---

## What are the current project risks?

| Risk | Severity | Status |
|------|----------|--------|
| No external audit | Critical | Open |
| Founder holds ~100% GBIT + all admin keys | Critical | Open (Phase 1) |
| Token buckets (500K/6M/3.5M) not on-chain | High (investor) | Open |
| Custody transfers not executed | High | Open |
| No production monitoring | High | Open |
| Contracts not Etherscan-verified | Medium | Open (API key pending) |
| Testnet ≠ mainnet safety | Medium | Inherent |
| Rebalance execution not built | Medium (scope) | By design |
| Inactive Safes must not be marketed as active governance | Medium (disclosure) | Disclosed |

Resolved in STEP 52/53: governance executor oracle/rewards paths; rewards accrual caps on balance updates; Sepolia bytecode alignment.

Full detail: `INVESTOR_TECHNICAL_DUE_DILIGENCE.md`, `PRE_FUNDING_GAP_REGISTER.md`.

---

## How will funding be used?

Per `FUNDING_PLAN.md` (Scenario B baseline: $150K–$435K indicative):

| Category | % of raise (indicative) | Spend |
|----------|-------------------------|-------|
| Audit & remediation | 35–45% | Third-party audit + defect fixes |
| Legal & compliance | 15–25% | Disclosure, entity, UK regulatory counsel if applicable |
| Operations | 25–35% | Hardware wallets, monitoring, on-call, infra |
| Mainnet & validation | 5–10% | Deployment gas, mainnet STEP 47/48 |
| Contingency | 10% | Audit scope creep, remediation overrun |

Funding releases in **four tranches** tied to milestones: audit engagement → audit in progress → remediation complete → mainnet gate.

Funding does **not** purchase launch readiness without completing mandatory go-live criteria.

---

## What are the next milestones?

No new roadmap phases are introduced. Execution follows STEP 55 planning:

| # | Milestone | Prerequisite |
|---|-----------|--------------|
| 1 | Funding close | Investor outreach (STEP 56) |
| 2 | External audit engagement | Funding Tranche 1 |
| 3 | Audit completion + remediation | Audit draft report |
| 4 | Hardware wallet migration + custody transfers | PM-01, PM-02 |
| 5 | Production monitoring + incident drill | PM-05, PM-10 |
| 6 | Mainnet deploy + validation | Audit clearance |
| 7 | Go-live gate review | All 11 mandatory gates in `MAINNET_GO_LIVE_CRITERIA.md` |

**Engineering remains frozen** until a confirmed defect requires a fix. No new protocol features are planned.

Indicative timeline post-funding: ~18–24 weeks to go-live gate review. See `POST_FUNDING_EXECUTION_ROADMAP.md`.

---

## Additional Documents

| Document | Use |
|----------|-----|
| `docs/investor/Goldbit-Investor-Conversation-Guide.pdf` | Spoken Q&A for investor calls (primary) |
| `GOLDBIT_EXECUTIVE_SUMMARY.md` | 2-page overview |
| `INVESTOR_TECHNICAL_DUE_DILIGENCE.md` | Full technical DD |
| `FUNDING_PLAN.md` | Tranches and scenarios |
| `UK_REGULATORY_READINESS_PACKAGE.md` | UK regulatory technical support |
| `FCA_SANDBOX_APPLICATION_PACKAGE.md` | FCA sandbox technical support |
| `INVESTOR_TARGET_REGISTER.md` | Outreach tracking |
| `MAINNET_GO_LIVE_CRITERIA.md` | Launch prerequisites |

---

*Goldbit investor FAQ v1.1. Factual answers only. Updated post STEP 59.*
