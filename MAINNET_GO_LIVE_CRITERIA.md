# Mainnet Go-Live Criteria — Goldbit Protocol

**Version:** 1.0  
**Date:** 2026-06-04  
**Purpose:** Define mandatory and conditional gates before public mainnet launch  
**Prerequisite:** Funding secured; post-funding roadmap in progress or complete  
**Engineering baseline:** STEP 52 source / STEP 53 Sepolia alignment  
**Excludes:** Architecture redesign, tokenomics modification

---

## 1. Document Purpose

This document is the **authoritative go / no-go checklist** for public mainnet launch. Mainnet **deployment and validation** may complete before go-live; **public launch** requires every mandatory gate below.

A gate is either:

- **MANDATORY** — launch blocked until passed
- **CONDITIONAL** — required if stated scope applies
- **RECOMMENDED** — launch permitted without it; risk accepted and disclosed

---

## 2. Launch Definitions

| Term | Meaning |
|------|---------|
| **Mainnet deploy** | Contracts live on Ethereum mainnet |
| **Mainnet validate** | STEP 47/48 equivalent PASS on mainnet |
| **Go-live** | Public launch authorization — users/partners may rely on production network |
| **Phase 1 launch** | Founder-controlled kernel; no DAO; buckets off-chain |

Go-live **≠** mainnet deploy. Deploy may occur in Phase 5 of `POST_FUNDING_EXECUTION_ROADMAP.md`; go-live follows Phase 6 review.

---

## 3. Mandatory Gates (All Required)

### G1 — External audit complete

| Field | Value |
|-------|-------|
| **ID** | GL-01 |
| **Maps to** | PF-01, PM-06 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Reputable firm completed review of V2 stack + adapters | Signed final report |
| Scope matches deployed bytecode | Commit hash in report |
| All Critical findings closed | `AUDITOR_FINDINGS_TRACKER.md` |
| All High findings closed or legally accepted with disclosure | Tracker + legal memo |

---

### G2 — Smart-contract bytecode integrity

| Field | Value |
|-------|-------|
| **ID** | GL-02 |
| **Maps to** | PF-02 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Mainnet bytecode matches audit-reviewed artifact | Bytecode diff or manifest |
| Full test suite passing | 287+ tests PASS log |
| No unreviewed contract changes since audit clearance | Git tag + changelog |
| Engineering freeze maintained except logged defects | Defect register |

---

### G3 — Hardware wallet & key segregation

| Field | Value |
|-------|-------|
| **ID** | GL-03 |
| **Maps to** | PM-01, PF-03 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Admin/deployer key on hardware wallet | Device record |
| Software deployer key retired | Key retirement log |
| Key ceremony documented (offline) | Ceremony record |
| Recovery procedure documented | Runbook |

---

### G4 — Custody transfers executed

| Field | Value |
|-------|-------|
| **ID** | GL-04 |
| **Maps to** | PM-02, PF-04 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| 500,000 GBIT → Private Allocation Wallet | Tx hash |
| 6,000,000 GBIT → Ecosystem Reserve Wallet | Tx hash |
| 3,500,000 GBIT → Growth Reserve Wallet | Tx hash |
| Deployer GBIT balance = 0 | On-chain read |
| `validate:token-custody` PASS (post phase) | Validation log |

**Note:** Transfers enforce **segregation**, not on-chain vesting. Disclosure must state Option A+ limits.

---

### G5 — Etherscan verification (mainnet)

| Field | Value |
|-------|-------|
| **ID** | GL-05 |
| **Maps to** | PM-03, PF-07 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| All 10 core V2 contracts verified | Etherscan links |
| Oracle adapters verified (if deployed) | Etherscan links |
| Constructor args match manifest | Manifest cross-check |

---

### G6 — Mainnet protocol validation

| Field | Value |
|-------|-------|
| **ID** | GL-06 |
| **Maps to** | PM-09 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Protocol validation script PASS on mainnet | Report equivalent to STEP 47 |
| End-to-end validation PASS on mainnet | Report equivalent to STEP 48 |
| Oracle feeds registered for launch scope | Feed manifest |
| Emergency pause / resume tested on mainnet | Test log |

---

### G7 — Production monitoring live

| Field | Value |
|-------|-------|
| **ID** | GL-07 |
| **Maps to** | PM-05, PF-08 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Alerts configured per PM-05 table | Config export |
| Test alert successfully delivered | Test log |
| On-call routing defined | Runbook |
| Hermes / oracle refresh automation (if Pyth used) | Procedure doc |

---

### G8 — Incident response readiness

| Field | Value |
|-------|-------|
| **ID** | GL-08 |
| **Maps to** | PM-10, PF-09 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Pause → review → resume drill completed on mainnet or testnet post-remediation | Drill record |
| Emergency contacts documented | Runbook |
| Communication template for incident | Ops doc |

---

### G9 — Audit report published

| Field | Value |
|-------|-------|
| **ID** | GL-09 |
| **Maps to** | PM-07, PF-06 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Public summary or full report available | URL or distribution log |
| Report matches deployed contracts | Version cross-check |

---

### G10 — Investor & user disclosure alignment

| Field | Value |
|-------|-------|
| **ID** | GL-10 |
| **Maps to** | PM-12, PF-05 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| External materials match on-chain reality | Legal sign-off |
| Phase 1 centralisation disclosed | Disclosure doc |
| Allocation buckets off-chain disclosed | Disclosure doc |
| Testnet vs mainnet distinction clear | Disclosure doc |
| Inactive Safes not represented as active governance | Disclosure doc |

---

### G11 — Go-live authorization

| Field | Value |
|-------|-------|
| **ID** | GL-11 |
| **Status** | ☐ Not met |

| Criterion | Evidence |
|-----------|----------|
| Formal go / no-go meeting held | Minutes |
| Founder authorization recorded | Signed decision |
| Legal clearance for launch jurisdiction | Legal memo (if applicable) |

---

## 4. Conditional Gates

### CG1 — UK regulated activity

| Field | Value |
|-------|-------|
| **ID** | GL-C01 |
| **Maps to** | PF-12 |
| **Applies when** | UK consumer or regulated activity in scope |

| Criterion | Evidence |
|-----------|----------|
| Regulatory pathway defined with counsel | FCA / MLR memo |
| Sandbox or authorization status documented | External filing status |
| Consumer-facing terms reviewed | Legal sign-off |

If UK retail exposure is **not** in launch scope, document exclusion in go-live minutes.

---

### CG2 — Metals sleeve (XAU/XAG)

| Field | Value |
|-------|-------|
| **ID** | GL-C02 |
| **Maps to** | PM-08, PF-11 |
| **Applies when** | Metals sleeve included in launch scope |

| Criterion | Evidence |
|-----------|----------|
| XAU/XAG feeds registered on mainnet | Feed registration log |
| Metals sleeve validated in mainnet E2E | Test log |

If metals deferred, launch scope document must list **BTC/ETH/USDC only**.

---

### CG3 — Rewards programme active at launch

| Field | Value |
|-------|-------|
| **ID** | GL-C03 |
| **Maps to** | PM-13, PF-14 |
| **Applies when** | Rewards claims enabled for users at go-live |

| Criterion | Evidence |
|-----------|----------|
| Rewards pool funded | On-chain balance |
| Funding procedure documented | Ops runbook |
| Accrual caps understood by ops | Runbook |

If rewards deferred at launch, governance must not register participants publicly until CG3 met.

---

## 5. Recommended (Non-Blocking)

| ID | Item | Maps to | Risk if skipped |
|----|------|---------|-----------------|
| GL-R01 | Git release tag for mainnet commit | PM-11 | Traceability |
| GL-R02 | Allocation release register operational | PM-14 | Off-chain ops |
| GL-R03 | Branch coverage uplift | PF-17 | Test depth |
| GL-R04 | Ownership migration to multisig | PM-04 | Centralisation (disclosed in Phase 1) |

Phase 1 launch **may proceed** without GL-R04 if centralisation is explicitly disclosed.

---

## 6. Explicit Non-Criteria (Not Required for Phase 1 Go-Live)

| Item | Reason |
|------|--------|
| Portfolio rebalance execution | Blueprint; not in Phase 1 kernel |
| AssetVault | Not deployed |
| On-chain vesting per bucket | Option A+ model |
| DAO / staking | Phase 2 |
| Protocol-wide 5% release governor | View-only; off-chain policy |
| Multisig governance activation | Phase 2 (PM-04 deferred) |
| Sepolia retirement | Testnet may remain for regression |

---

## 7. Master Checklist

| # | Gate | ID | Type | Met |
|---|------|----|------|-----|
| 1 | External audit complete | GL-01 | Mandatory | ☐ |
| 2 | Bytecode integrity | GL-02 | Mandatory | ☐ |
| 3 | Hardware wallet migration | GL-03 | Mandatory | ☐ |
| 4 | Custody transfers | GL-04 | Mandatory | ☐ |
| 5 | Mainnet Etherscan verified | GL-05 | Mandatory | ☐ |
| 6 | Mainnet STEP 47/48 PASS | GL-06 | Mandatory | ☐ |
| 7 | Monitoring live | GL-07 | Mandatory | ☐ |
| 8 | Incident drill complete | GL-08 | Mandatory | ☐ |
| 9 | Audit report published | GL-09 | Mandatory | ☐ |
| 10 | Disclosure alignment | GL-10 | Mandatory | ☐ |
| 11 | Go-live authorization | GL-11 | Mandatory | ☐ |
| 12 | UK regulatory (if applicable) | GL-C01 | Conditional | ☐ / N/A |
| 13 | Metals feeds (if in scope) | GL-C02 | Conditional | ☐ / N/A |
| 14 | Rewards active (if in scope) | GL-C03 | Conditional | ☐ / N/A |

**Go-live rule:** All **Mandatory** gates met. All applicable **Conditional** gates met or scope explicitly reduced in authorization record.

---

## 8. Current Status (Pre-Funding)

| Category | Count met | Count total |
|----------|-----------|-------------|
| Mandatory | 0 | 11 |
| Conditional | 0 | 3 (scope TBD) |
| Recommended | 0 | 4 |

**Verdict:** **NOT READY** for mainnet go-live. Engineering validation on Sepolia (STEP 53) does not satisfy this checklist.

---

## 9. Gate Review Process

| Step | Action | Owner |
|------|--------|-------|
| 1 | Engineering submits evidence per gate | Engineering |
| 2 | Ops verifies operational gates (G7, G8) | Ops |
| 3 | Legal verifies G10, CG1 | Legal |
| 4 | Founder chairs go-live meeting (G11) | Founder |
| 5 | Update checklist; archive evidence | Ops |

Review cadence: at minimum **after Phase 3, Phase 5, and Phase 6** of post-funding roadmap.

---

## 10. Cross-References

| Document | Role |
|----------|------|
| `PRE_MAINNET_ACTION_REGISTER.md` | PM-01–PM-14 detail |
| `PRE_FUNDING_GAP_REGISTER.md` | PF gap mapping |
| `POST_FUNDING_EXECUTION_ROADMAP.md` | Execution sequence |
| `FUNDING_PLAN.md` | Funding tranches |
| `GOLDBIT_PROTOCOL_READINESS_2026.md` | Current readiness snapshot |

---

*Mainnet go-live criteria. Authoritative launch gate. Update as gates are met.*
