# STEP 43 — Governance Multisig Architecture Plan Report

**Date:** 2026-06-04  
**Scope:** Planning and documentation only  
**Constraints honored:** No deployments, no ownership migration, no contract changes

**Builds on:** STEP 42 Guardian architecture

---

## Task Summary

| Task | Description | Result |
|------|-------------|--------|
| 1 | Governance role definition | **PASS** |
| 2 | Governance authority review | **PASS** |
| 3 | Governance Safe deployment plan | **PASS** |
| 4 | Governance operations runbook | **PASS** |
| 5 | Ownership migration validation | **PASS** |
| 6 | Governance security review | **PASS** |

---

## Task 1 — Governance Role Definition

**PASS**

**Deliverable:** `docs/governance/GOVERNANCE_MULTISIG_SPEC.md`

| Requirement | Covered |
|-------------|---------|
| Purpose | ✅ Policy / proposal authority |
| Responsibilities | ✅ Proposal lifecycle, module policy via executor |
| Authority boundaries | ✅ vs Guardian, vs modules |
| Governance powers | ✅ Direct + indirect (7 action types) |
| Limitations | ✅ No pause, no direct module calls |
| Operational procedures | ✅ Safe tx pattern |
| Voting procedures | ✅ Off-chain + on-chain founder phase |
| Emergency interaction with Guardian | ✅ Pause/cancel/coordination |
| 5 signers / 3 confirmations | ✅ With rationale |

---

## Task 2 — Governance Authority Review

**PASS**

**Deliverable:** `docs/governance/GOVERNANCE_AUTHORITY_MATRIX.md`

| Contract | Post-migration owner | Consistent with STEP 42 |
|----------|---------------------|-------------------------|
| GoldbitToken | Custody policy | ✅ |
| OracleManagerV2 | GovernanceExecutorV2 | ✅ |
| RulesEngineV2 | GovernanceExecutorV2 | ✅ |
| AllocationEngineV2 | GovernanceExecutorV2 | ✅ |
| TreasuryManagerV2 | GovernanceExecutorV2 | ✅ |
| RewardsManagerV2 | GovernanceExecutorV2 | ✅ |
| GovernanceExecutorV2 | Immutable | ✅ |
| EmergencyController | Guardian Multisig | ✅ |
| GovernanceV2 | **Governance Multisig** | ✅ |

**No inconsistencies** with `AUTHORITY_MATRIX.md` or `OWNERSHIP_TARGETS.md`.

---

## Task 3 — Governance Safe Deployment Plan

**PASS**

**Deliverable:** `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md`

Covers: Sepolia deploy, signer onboarding, threshold, approval process, execution, replacement, compromised signer, lost signer, verification drills.

---

## Task 4 — Governance Operations Runbook

**PASS**

**Deliverable:** `docs/runbooks/GOVERNANCE_OPERATIONS.md`

Covers: parameter updates, treasury, oracle, protocol config, Guardian cooperation, approval/execution/validation workflows, action templates.

---

## Task 5 — Ownership Migration Validation

**PASS**

**Deliverable:** `docs/governance/OWNERSHIP_VALIDATION_REVIEW.md`

| Review item | Outcome |
|-------------|---------|
| Every contract destination confirmed | ✅ 7 Ownable + 3 non-Ownable documented |
| Ambiguities | 3 minor — none blocking |
| Ownership gaps | 7 documented (rewards, oracle register, token, etc.) |
| Missing validation | 7 future tooling items — current validator sufficient |

Tooling alignment: `transfer-ownership-v2.js` and `validate-ownership-v2.js` match documented architecture.

---

## Task 6 — Governance Security Review

**PASS**

**Deliverable:** `docs/reviews/GOVERNANCE_SECURITY_REVIEW.md`

Covers: key management, Safe security, threshold analysis, operational risks, capture risks, collusion, recovery recommendations.

---

## Files Created

| File |
|------|
| `docs/governance/GOVERNANCE_MULTISIG_SPEC.md` |
| `docs/governance/GOVERNANCE_AUTHORITY_MATRIX.md` |
| `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md` |
| `docs/governance/OWNERSHIP_VALIDATION_REVIEW.md` |
| `docs/runbooks/GOVERNANCE_OPERATIONS.md` |
| `docs/reviews/GOVERNANCE_SECURITY_REVIEW.md` |
| `STEP43_GOVERNANCE_PLAN_REPORT.md` |

## Files Modified

None (planning-only step).

---

## Final Governance Architecture

### Multisig Configuration

| Safe | Signers | Threshold |
|------|---------|-----------|
| **Guardian Safe** | 5 | **3-of-5** |
| **Governance Safe** | 5 | **3-of-5** |

**Overlap policy:** ≤1 signer may serve on both Safes.

### Ownership Mapping

```
┌─────────────────────────────────────────────────────────────────┐
│                    GOLD BIT V2 — FINAL OWNERSHIP                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Guardian Safe (3-of-5)                                         │
│       │                                                         │
│       └──► EmergencyController                                  │
│                 │                                               │
│                 └──► gates all modules when not NORMAL            │
│                                                                 │
│  Governance Safe (3-of-5)                                       │
│       │                                                         │
│       └──► GovernanceV2  ──(48h timelock)──►                   │
│                    GovernanceExecutorV2                         │
│                         │                                       │
│                         ├──► OracleManagerV2                    │
│                         ├──► RulesEngineV2                      │
│                         ├──► AllocationEngineV2                 │
│                         ├──► TreasuryManagerV2                  │
│                         └──► RewardsManagerV2                   │
│                                                                 │
│  GoldbitToken ──► custody policy (no Ownable)                   │
│  RecoveryCoordinatorV2 ──► immutable (permissionless keeper)    │
│  Adapters ──► immutable per feed                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Summary table

| Asset / Contract | Owner |
|------------------|-------|
| `EmergencyController` | **Guardian Safe** |
| `GovernanceV2` | **Governance Safe** |
| Oracle, Rules, Allocation, Treasury, Rewards | **GovernanceExecutorV2** (indirect via Governance Safe) |
| `GovernanceExecutorV2` | Immutable — no owner |
| `GoldbitToken` | Custody policy — not multisig-owned |

> **Clarification:** "All governance modules" are **controlled by** Governance Safe through proposals, but **owned by** GovernanceExecutorV2 on-chain. Only `GovernanceV2` and `EmergencyController` are Safe-owned contracts.

---

## Governance Deployment Sequence (STEP 44+)

| Step | Action |
|------|--------|
| 1 | Deploy Guardian Safe (STEP 42 plan) |
| 2 | Deploy Governance Safe (`GOVERNANCE_SAFE_DEPLOYMENT.md`) |
| 3 | Record both addresses in `.env` |
| 4 | Protocol deploy + oracle bootstrap (steps 1–4) |
| 5 | `DRY_RUN=true npm run ownership:transfer-v2` |
| 6 | Live ownership migration (EC→Guardian, Gov→Governance, modules→Executor) |
| 7 | `npm run validate:ownership-v2` |
| 8 | Governance proposal drill + Guardian pause drill |

---

## Documented Gaps (not STEP 43 blockers)

| ID | Gap | Owner |
|----|-----|-------|
| G-01 | `registerAssetFeed` not in executor allowlist | Pre-migration bootstrap |
| G-02 | RewardsManager admin not governable | Future executor actions |
| G-03 | `pauseAssetOracle` not governable | Guardian global pause |
| G-04 | Validator does not check Safe ≠ Safe | Manual verify |
| G-05 | `GoldbitToken` not in ownership validator | Manual custody audit |

---

## Final Status

# READY FOR STEP 44

Governance Multisig architecture, authority matrix, Safe deployment plan, operations runbook, ownership validation review, and security review are complete and consistent with STEP 42 Guardian planning and existing migration tooling.

**STEP 44** may proceed with Governance Safe deployment and full Sepolia multisig integration per `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`.

---

*No deployments, ownership transfers, or contract modifications were performed in STEP 43.*
