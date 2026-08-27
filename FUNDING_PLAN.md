# Goldbit Funding Plan

**Version:** 1.0  
**Date:** 2026-06-04  
**Phase:** Funding preparation (post STEP 54)  
**Engineering status:** **FROZEN** — changes only for discovered defects  
**Scope:** Capital planning to close P0/P1 gaps before mainnet  
**Excludes:** Contract, tokenomics, or architecture modification

---

## 1. Purpose

This plan defines **how much funding Goldbit requires**, **what it funds**, **in what sequence**, and **what milestones unlock each spend category**. It is derived from `PRE_FUNDING_GAP_REGISTER.md`, `PRE_MAINNET_ACTION_REGISTER.md`, and STEP 47–54 outputs.

This document is **not** a securities offering, pitch deck, or valuation statement.

---

## 2. Current State

| Dimension | Status |
|-----------|--------|
| Engineering validation (Sepolia) | Complete (STEP 53 PASS) |
| External audit | Not started |
| Mainnet | Not deployed |
| Custody / keys | Not executed |
| Investor DD pack | Complete (STEP 54) |
| Regulatory technical pack | Complete (STEP 54) |

Goldbit is transitioning from **development** to **funding preparation**. No further protocol engineering is planned unless a defect is discovered during audit or operations.

---

## 3. Funding Objectives

| Objective | Gap IDs | Outcome |
|-----------|---------|---------|
| Complete external security audit | PF-01, PF-02 | Published findings + remediation |
| Establish operational security | PF-03, PF-04 | Hardware keys + custody segregation |
| Enable regulated/investor disclosure | PF-05, PF-06 | Aligned external materials |
| Prepare production operations | PF-07, PF-08, PF-09 | Verification, monitoring, drills |
| Execute mainnet launch | PF-10, PF-11 | Deployed + validated mainnet stack |
| Regulatory pathway (if UK) | PF-12 | Counsel-led; scope TBD by entity |

---

## 4. Funding Scenarios

Indicative planning bands. Final amounts depend on vendor quotes, entity structure, and team size.

### Scenario A — Minimum viable launch path

Closes **P0 only** + mainnet deploy/validation. Assumes lean ops and UK legal deferred.

| Category | Low | High |
|----------|-----|------|
| Smart-contract audit | $40,000 | $80,000 |
| Audit remediation | $15,000 | $35,000 |
| Legal (disclosure minimum) | $10,000 | $25,000 |
| Hardware + custody ops | $5,000 | $10,000 |
| Mainnet deploy + validation | $5,000 | $15,000 |
| **Total** | **$75,000** | **$165,000** |

**Risk:** No monitoring runway; regulatory exposure unmanaged; single-operator fragility.

### Scenario B — Recommended pre-mainnet (target)

Closes **P0 + P1**. Matches ~80–90% mainnet readiness in `MAINNET_GAP_ANALYSIS.md`.

| Category | Low | High |
|----------|-----|------|
| Smart-contract audit | $50,000 | $120,000 |
| Audit remediation | $20,000 | $50,000 |
| Legal / regulatory (UK entry) | $25,000 | $100,000 |
| Operations (12-month segment) | $50,000 | $150,000 |
| Mainnet deploy + validation | $5,000 | $15,000 |
| **Total** | **$150,000** | **$435,000** |

**This is the planning baseline for STEP 55.**

### Scenario C — Extended runway (18 months)

Adds Phase 2 preparation reserve (PF-13–PF-17) without committing to architecture changes.

| Category | Amount |
|----------|--------|
| Scenario B total | $150,000 – $435,000 |
| Extended ops / engineering reserve | $75,000 – $200,000 |
| **Total** | **$225,000** – **$635,000** |

---

## 5. Use-of-Funds Allocation (Scenario B)

| Bucket | % of raise | Primary spend |
|--------|------------|---------------|
| **Audit & remediation** | 35–45% | Firm fees, engineering fix time |
| **Legal & compliance** | 15–25% | Disclosure, entity, FCA counsel |
| **Operations** | 25–35% | Monitoring, keys, on-call, infra |
| **Mainnet & validation** | 5–10% | Gas, RPC, validation runs |
| **Contingency** | 10% | Audit overrun, remediation scope creep |

Contingency is **not** optional for audit-led projects; remediation scope is unknown until PF-01 completes.

---

## 6. Funding Tranches & Milestones

Funding should release against **verified milestones**, not calendar assumptions.

### Tranche 1 — Audit engagement (upon close)

| Milestone | Evidence | Unlocks |
|-----------|----------|---------|
| Funds received | Bank / escrow confirmation | 40% of audit bucket |
| Audit SOW signed | Signed scope with STEP 50/51 package | Audit firm kickoff |
| Commitment letter to investors | Executed or term sheet | Legal disclosure work start |

**Spend:** PF-01 initiation, PF-05 legal kickoff, PF-07 (Etherscan API setup).

### Tranche 2 — Audit in progress (weeks 2–8)

| Milestone | Evidence | Unlocks |
|-----------|----------|---------|
| Audit draft report received | Firm delivery | Remediation planning |
| Hardware wallet procured | Device receipt + ceremony plan | PF-03 start |
| Monitoring vendor selected | SOW or trial account | PF-08 design |

**Spend:** PF-03, PF-08 setup, ongoing legal.

### Tranche 3 — Remediation complete (post-audit)

| Milestone | Evidence | Unlocks |
|-----------|----------|---------|
| Zero open Critical findings | `AUDITOR_FINDINGS_TRACKER.md` | Mainnet planning |
| Zero open High findings (or disclosed acceptance) | Tracker + legal sign-off | PF-06 publication |
| Custody transfers executed | On-chain tx hashes + validation | PF-04 complete |
| Hardware migration complete | Ceremony record | PM-01 complete |

**Spend:** PF-02 engineering (defect-only), PF-04, PF-10 preparation.

### Tranche 4 — Mainnet gate (final)

| Milestone | Evidence | Unlocks |
|-----------|----------|---------|
| Mainnet STEP 47/48 PASS | Validation reports | Go-live authorization |
| Monitoring live | Alert test log | PM-05 complete |
| Incident drill complete | Drill record | PM-10 complete |
| Go-live criteria met | `MAINNET_GO_LIVE_CRITERIA.md` checklist | Public launch decision |

**Spend:** PF-10, PF-11, production ops runway.

---

## 7. Funding Sources (Planning Categories)

| Source type | Fit | Notes |
|-------------|-----|-------|
| Angel / pre-seed equity | High | Technical DD pack ready (STEP 54) |
| Crypto-native fund | High | On-chain evidence strong |
| Grant (innovation / R&D) | Medium | FCA sandbox technical pack available |
| Strategic partner | Medium | Requires clear scope boundary |
| Debt | Low | Pre-revenue; audit risk |
| Token sale | **Out of scope** | Not planned; no public sale active |

Entity structure and securities compliance are **legal prerequisites** — not documented here.

---

## 8. Engineering Freeze Policy

| Rule | Detail |
|------|--------|
| Default | No contract, tokenomics, or architecture changes |
| Exception | Confirmed defect (audit finding, validation failure, security incident) |
| Process | Log in defect register → fix → re-validate → update audit tracker |
| Sepolia | Maintain alignment; no discretionary redeploys |

Frozen codebase reference: **STEP 52 source**, **STEP 53 Sepolia manifest** (`deployments/sepolia-v2/addresses.json`).

---

## 9. Funding Timeline (Indicative)

Assumes Scenario B close at T+0. Calendar ranges, not commitments.

| Phase | Window | Activities |
|-------|--------|------------|
| **F0 — Funding prep** | T+0 to close | Investor outreach, DD, legal entity prep |
| **F1 — Audit** | T+0 to T+12 weeks | PF-01, PF-07 |
| **F2 — Remediation** | T+8 to T+18 weeks | PF-02 (defect-only), PF-03, PF-04 |
| **F3 — Ops hardening** | T+10 to T+20 weeks | PF-08, PF-09, PF-05/06 |
| **F4 — Mainnet** | T+16 to T+24 weeks | PF-10, PF-11, go-live gate |

Parallel legal/regulatory (PF-12) runs throughout F1–F4 if UK path is pursued.

---

## 10. Success Criteria for Funding Round

Funding is **effectively deployed** when:

| # | Criterion |
|---|-----------|
| 1 | External audit completed and report published (summary minimum) |
| 2 | All P0 gaps in `PRE_FUNDING_GAP_REGISTER.md` closed |
| 3 | All mandatory gates in `MAINNET_GO_LIVE_CRITERIA.md` passed |
| 4 | Engineering freeze maintained except audit-driven defects |
| 5 | Investor disclosures aligned with on-chain reality |

---

## 11. Cross-References

| Document | Role |
|----------|------|
| `PRE_FUNDING_GAP_REGISTER.md` | Gap inventory |
| `POST_FUNDING_EXECUTION_ROADMAP.md` | Post-close execution |
| `INVESTOR_TRACKING_REGISTER.md` | Pipeline tracking |
| `MAINNET_GO_LIVE_CRITERIA.md` | Launch gate |
| `INVESTOR_TECHNICAL_DUE_DILIGENCE.md` | DD handoff |
| `FCA_SANDBOX_APPLICATION_PACKAGE.md` | Regulatory technical support |

---

*Goldbit funding plan. Planning document only. Not an offer.*
