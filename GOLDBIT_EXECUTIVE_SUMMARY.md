# Goldbit — Executive Summary

**Version:** 1.1  
**Date:** 2026-06-04  
**Audience:** Investors, accelerators, FCA discussions, funding conversations  
**Length:** ≤ 2 pages  
**Status:** Post STEP 57 — engineering frozen; funding preparation active  
**Disclaimer:** Factual project summary. Not an offer, securities filing, or investment recommendation.

---

## Founder & Vision

**Ali Niazi** conceived Goldbit after years of observing limitations in traditional investment access and the volatility of cryptocurrency markets. The objective is a transparent, rules-based digital asset framework focused on diversification, operational discipline, and long-term sustainability — implemented as verifiable on-chain logic, not opaque discretionary management.

---

## What Goldbit Is

Goldbit is an on-chain protocol built around **GBIT**, a fixed-supply ERC-20 token (10 million maximum). The protocol encodes portfolio risk rules, allocation targets, treasury routing, loyalty rewards, and emergency controls as **transparent smart-contract logic** on Ethereum.

Goldbit is **not** a finished asset-management product. It is an **on-chain risk management and governance framework** — the rules layer for a multi-sleeve portfolio model. Trade execution, on-chain asset custody (`AssetVault`), and DAO governance are **not implemented** in the current release.

The protocol is deployed and validated on **Sepolia testnet only**. Mainnet is not deployed. No public token sale is active.

---

## Why This Matters

Stakeholders in traditional and digital asset markets often cannot independently verify how risk rules are applied. Goldbit explores whether transparency, diversification targets, accessible fractional participation, and rule-based governance — with reduced reliance on discretionary decision-making — can be expressed as auditable on-chain logic. This is a design and engineering objective; it does not guarantee returns, regulatory approval, or consumer outcomes.

---

## Problem Being Solved

Portfolio risk management — drawdown limits, recovery monitoring, oracle failover, and emergency pause — is typically implemented as **opaque operational policy** inside funds, banks, or discretionary managers. Stakeholders cannot independently verify how rules are applied or whether failover procedures exist.

Goldbit addresses this by implementing institutional-style risk logic **on-chain**, where rules, state transitions, and administrative actions are visible and testable. The objective is **verifiable risk governance**, not guaranteed returns or physical gold custody through the token itself.

---

## Solution

Goldbit V2 provides a modular smart-contract stack:

| Component | Function |
|-----------|----------|
| **GoldbitToken** | Fixed 10M GBIT supply; no mint function after deployment |
| **OracleManagerV2** | Dual-feed oracle system (Chainlink primary, Pyth backup) with failover |
| **RulesEngineV2** | Drawdown detection → safety exit → recovery monitoring per asset sleeve |
| **RecoveryCoordinatorV2** | Recovery assessment with 7-day confirmation timer |
| **AllocationEngineV2** | Target portfolio weights in basis points; rebalance **planning** only |
| **TreasuryManagerV2** | Fee routing to five operational wallets (40/25/15/10/10 BPS) |
| **RewardsManagerV2** | Loyalty rewards — claim from pre-funded pool |
| **GovernanceV2 + Executor** | Founder-controlled proposals with 48-hour timelock and allowlisted execution |
| **EmergencyController** | Global pause across operational modules |

Engineering validation on Sepolia is **complete** (STEP 47–53). An external security audit is **prepared but not performed**.

---

## Target Allocation Framework

Goldbit defines two allocation layers. They must not be conflated.

### Portfolio allocation (on-chain targets)

| Sleeve | Target weight |
|--------|---------------|
| Gold (PAXG) | 25% |
| Sovereign reserves (OUSG / bIB01) | 25% |
| USDC safety reserve | 25% |
| BTC / ETH | 15% |
| Silver / platinum | 10% |

These are **planning targets**. The protocol does not execute trades or hold portfolio assets on-chain today.

### Token supply allocation (documented custody buckets)

| Bucket | Amount | % of 10M supply |
|--------|--------|-----------------|
| Private allocation | 500,000 GBIT | 5% |
| Ecosystem reserve | 6,000,000 GBIT | 60% |
| Growth reserve | 3,500,000 GBIT | 35% |

Only the **10M hard cap** is enforced on-chain. Bucket segregation is an **operational custody model** (Option A+). Transfers to dedicated wallets are **planned but not yet executed** — the deployer currently holds ~100% of GBIT.

---

## Current Project Status

| Dimension | Status |
|-----------|--------|
| Smart-contract engineering (testnet) | Complete — ready for external audit |
| Sepolia deployment | Aligned with STEP 52 source (STEP 53) |
| External audit | Not started |
| Mainnet | Not deployed |
| Custody segregation | Not executed |
| Production monitoring | Not implemented |
| Engineering changes | **Frozen** — defect-only |

**Governance:** Phase 1 founder control. One deployer EOA holds administrative rights over all modules and ~100% of GBIT. Gnosis Safes are deployed on testnet but **inactive**. This is documented and intentional for the current phase; it is not decentralised governance.

---

## Project Traction

| Milestone | Status |
|-----------|--------|
| STEP 47–53 validation | Complete (PASS; warnings documented) |
| Automated tests | 287 passing |
| Repository coverage | ~81% statements |
| Sepolia deployment | Active (10 core contracts, STEP 53 aligned) |
| Audit package | Complete (STEP 50/51); engagement not started |
| Investor readiness package | Complete (STEP 54–56) |
| UK / FCA readiness package | Complete (STEP 54, 58) |
| Investor target research | Complete (STEP 57) |

Validated on testnet: emergency pause, oracle failover, drawdown/recovery, treasury distribution, rewards claims, governance proposal lifecycle. Full 48-hour timelock and 7-day recovery reset proven locally; live Sepolia timelock execution not demonstrated.

---

## Funding Objective

Capital is required to close pre-mainnet gaps: external audit, hardware wallet migration, custody transfers, legal/regulatory alignment, production monitoring, and mainnet validation.

**Planning baseline (Scenario B):** $150,000–$435,000 indicative. See `FUNDING_PLAN.md`. Funding does not by itself make Goldbit launch-ready — 0/11 mandatory go-live gates met (`MAINNET_GO_LIVE_CRITERIA.md`).

---

## Why Goldbit Is Different

| Differentiator | Fact |
|----------------|------|
| **Transparent risk rules** | Drawdown, recovery, and emergency logic are on-chain and testable |
| **Oracle resilience** | Dual-feed failover (Chainlink + Pyth) — validated on testnet |
| **Fixed supply** | 10M GBIT cap enforced in contract |
| **Honest scope boundary** | Execution layer, AssetVault, and DAO are **not built** |

**What Goldbit is not:** Not physical gold, a gold ETF, a stablecoin, or an audited mainnet product. Not decentralised today. Does not guarantee performance or token value. GBIT is not a claim on underlying assets held by the smart contracts.

---

## Key Risks (Summary)

- No external audit completed
- Founder centralisation — single EOA controls token and protocol
- Token allocation buckets not enforced on-chain
- Custody transfers not executed
- No production monitoring
- Testnet validation does not prove mainnet safety

Full detail: `INVESTOR_TECHNICAL_DUE_DILIGENCE.md`, `PRE_FUNDING_GAP_REGISTER.md`.

---

## Document References

| Audience | Document |
|----------|----------|
| Quick Q&A | `GOLDBIT_INVESTOR_FAQ.md` |
| Technical depth | `INVESTOR_TECHNICAL_DUE_DILIGENCE.md` |
| Funding detail | `FUNDING_PLAN.md` |
| UK regulatory | `UK_REGULATORY_READINESS_PACKAGE.md` |
| Launch gates | `MAINNET_GO_LIVE_CRITERIA.md` |

---

*Goldbit executive summary v1.1. Factual. No hype. Engineering frozen at STEP 52/53 baseline.*
