# STEP 42 — Guardian Multisig Architecture Plan Report

**Date:** 2026-06-04  
**Scope:** Planning and documentation only  
**Constraints honored:** No deployments, no ownership migration, no contract changes

---

## Task Summary

| Task | Description | Result |
|------|-------------|--------|
| 1 | Guardian role definition | **PASS** |
| 2 | Contract authority mapping | **PASS** |
| 3 | Safe deployment plan | **PASS** |
| 4 | Emergency runbook | **PASS** |
| 5 | Ownership migration mapping | **PASS** |

---

## Task 1 — Guardian Role Definition

**PASS**

**Deliverable:** `docs/governance/GUARDIAN_MULTISIG_SPEC.md`

| Requirement | Covered |
|-------------|---------|
| Purpose | ✅ Emergency operational authority |
| Responsibilities | ✅ Incident, pause, review, resume |
| Powers | ✅ Direct EC + indirect gating |
| Limitations | ✅ No governance, treasury, upgrades |
| Emergency authority | ✅ State machine documented |
| Operational procedures | ✅ Safe tx pattern, incident ref format |
| Required signers | ✅ **5 signers** with role profiles |
| Required confirmations | ✅ **3 confirmations** with reasoning |

---

## Task 2 — Contract Authority Mapping

**PASS**

**Deliverable:** `docs/governance/AUTHORITY_MATRIX.md`

| Contract (requested) | Canonical name | Future owner |
|---------------------|----------------|--------------|
| GoldbitTokenV2 | `GoldbitToken` | Custody policy (no Ownable) |
| OracleManagerV2 | `OracleManagerV2` | GovernanceExecutorV2 |
| RulesEngineV2 | `RulesEngineV2` | GovernanceExecutorV2 |
| AllocationEngineV2 | `AllocationEngineV2` | GovernanceExecutorV2 |
| TreasuryManagerV2 | `TreasuryManagerV2` | GovernanceExecutorV2 |
| RewardsManagerV2 | `RewardsManagerV2` | GovernanceExecutorV2 |
| GovernanceV2 | `GovernanceV2` | Governance Multisig |
| EmergencyControllerV2 | `EmergencyController` | **Guardian Multisig** |

Also documented: `GovernanceExecutorV2`, `RecoveryCoordinatorV2`, adapters.

---

## Task 3 — Safe Deployment Plan

**PASS**

**Deliverable:** `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`

| Requirement | Covered |
|-------------|---------|
| Sepolia deployment steps | ✅ Safe UI + CLI outline |
| Signer onboarding | ✅ Per-signer checklist |
| Threshold configuration | ✅ 3-of-5 + change policy |
| Verification process | ✅ V1–V4 checks |
| Recovery process | ✅ UI fallback, wrong address |
| Lost signer process | ✅ 1/2/3+ signer scenarios |
| Compromised signer process | ✅ removeOwner runbook |

---

## Task 4 — Emergency Runbook

**PASS**

**Deliverable:** `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`

| Scenario | Severity levels | Actions |
|----------|----------------|---------|
| Oracle failure | ✅ C/H/M/L | ✅ |
| Feed manipulation | ✅ C/H/M/L | ✅ |
| Treasury anomaly | ✅ C/H/M/L | ✅ |
| Contract pause | ✅ | ✅ Full procedure |
| Deployment incident | ✅ C/H/M/L | ✅ |
| Ownership incident | ✅ C/H/M/L | ✅ |

---

## Task 5 — Ownership Migration Mapping

**PASS**

**Deliverable:** `docs/governance/OWNERSHIP_TARGETS.md`

| Source reviewed | Mapped |
|-----------------|--------|
| `transfer-ownership-v2.js` | ✅ 7-step sequence |
| `validate-ownership-v2.js` | ✅ pre/post phases |
| `v2-ownership.js` | ✅ `OWNERSHIP_TRANSFER_SEQUENCE`, `getExpectedOwner` |

All contracts have documented final ownership destination aligned with on-chain tooling.

---

## Files Created

| File |
|------|
| `docs/governance/GUARDIAN_MULTISIG_SPEC.md` |
| `docs/governance/AUTHORITY_MATRIX.md` |
| `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md` |
| `docs/governance/OWNERSHIP_TARGETS.md` |
| `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md` |
| `STEP42_GUARDIAN_PLAN_REPORT.md` |

## Files Modified

None (planning-only step).

---

## Final Recommendations

### Guardian signer count

**5 signers**

### Guardian threshold

**3-of-5 confirmations**

### Guardian ownership targets

| Owns directly | Does not own |
|---------------|--------------|
| `EmergencyController` | All other protocol contracts |

Effective emergency power extends **indirectly** via `ProtocolOperationsPaused` gating on all V2 operational modules and `GovernanceV2`.

### Guardian deployment sequence

| Step | Action | Reference |
|------|--------|-----------|
| 1 | Identify 5 signers + provision keys | `GUARDIAN_SAFE_DEPLOYMENT.md` |
| 2 | Deploy Safe on Sepolia (3-of-5) | Safe UI step-by-step |
| 3 | Execute signing drill | Verification V2 |
| 4 | Record `GUARDIAN_MULTISIG_ADDRESS` in `.env` | `.env.example` |
| 5 | Verify owner count + threshold | Verification V1 |
| 6 | Complete protocol steps 1–5 (deploy, feeds, treasury) | `SEPOLIA_DEPLOYMENT_SEQUENCE.md` |
| 7 | Deploy Governance Safe (parallel, step 7) | Separate doc (STEP 43+) |
| 8 | `DRY_RUN=true npm run ownership:transfer-v2` | Transfer step 1 = EC → Guardian |
| 9 | Live ownership migration | `transfer-ownership-v2.js` |
| 10 | `npm run validate:ownership-v2` | Confirm `EC.owner() == Guardian Safe` |
| 11 | Optional pause drill | Verification V3 |

---

## Known Limitations (documented, not blockers for STEP 43)

| ID | Limitation | Mitigation |
|----|------------|------------|
| L-01 | Guardian cannot `pauseAssetOracle` directly | Global pause; governance per-asset pause |
| L-02 | Guardian ≠ Governance signer overlap should be minimized | Policy in Safe deployment doc |
| L-03 | 3-of-5 unavailable during pause is S1 | Signer contact tree + drills |
| L-04 | `EmergencyController` has no V2 suffix in codebase | Documented in authority matrix |

---

## Remaining Work Before Live Guardian Authority

These are **STEP 43+ execution** items — not documentation gaps:

| # | Item | Step |
|---|------|------|
| 1 | Deploy Guardian Safe on Sepolia | STEP 43 |
| 2 | Deploy Governance Safe on Sepolia | STEP 43 |
| 3 | Deploy protocol (`deploy:sepolia-v2`) | STEP 43 |
| 4 | Oracle bootstrap pre-migration | STEP 43 |
| 5 | Ownership migration | STEP 43 |
| 6 | Post-migration pause drill | STEP 43 |

---

## Final Status

# READY FOR STEP 43

Guardian Multisig architecture, authority separation, Safe deployment plan, incident response runbook, and ownership target mapping are complete and aligned with existing `transfer-ownership-v2.js` / `validate-ownership-v2.js` tooling.

**STEP 43** may proceed with Guardian Safe deployment and integration into the Sepolia deployment sequence.

---

*No deployments, ownership transfers, or contract modifications were performed in STEP 42.*
