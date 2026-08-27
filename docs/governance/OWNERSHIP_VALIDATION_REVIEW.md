# Ownership Validation Review — Goldbit V2

**Version:** 1.0  
**Date:** 2026-06-04  
**Scope:** STEP 43 Task 5 — review of `transfer-ownership-v2.js`, `validate-ownership-v2.js`, `v2-ownership.js`  
**No code changes** — documentation and gap analysis only

---

## Source Files Reviewed

| File | Role |
|------|------|
| `scripts/ownership/transfer-ownership-v2.js` | Executes 7-step `transferOwnership` sequence |
| `scripts/validation/validate-ownership-v2.js` | Post/pre migration ownership + link validation |
| `scripts/lib/v2-ownership.js` | Shared targets, sequence, validators |

---

## Confirmed Ownership Destinations

| Contract | Transfer step | Post-migration `owner()` | Validated (post) |
|----------|---------------|--------------------------|------------------|
| `EmergencyController` | 1 | `GUARDIAN_MULTISIG_ADDRESS` | ✅ |
| `GovernanceV2` | 2 | `GOVERNANCE_MULTISIG_ADDRESS` | ✅ |
| `OracleManagerV2` | 3 | `GovernanceExecutorV2` | ✅ |
| `RulesEngineV2` | 4 | `GovernanceExecutorV2` | ✅ |
| `AllocationEngineV2` | 5 | `GovernanceExecutorV2` | ✅ |
| `TreasuryManagerV2` | 6 | `GovernanceExecutorV2` | ✅ |
| `RewardsManagerV2` | 7 | `GovernanceExecutorV2` | ✅ |

### Not transferred (by design)

| Contract | Reason | Validated |
|----------|--------|-----------|
| `GoldbitToken` | No Ownable | ❌ Not in validator |
| `GovernanceExecutorV2` | Not Ownable | Immutable links only |
| `RecoveryCoordinatorV2` | Not Ownable | Immutable links only |
| Adapters | Immutable | ❌ Not in validator |

**Conclusion:** Every Ownable contract in the migration sequence has a **unambiguous** destination consistent with `AUTHORITY_MATRIX.md` and `OWNERSHIP_TARGETS.md`.

---

## Transfer Script Analysis

### Strengths

| ID | Finding |
|----|---------|
| T-01 | Enforces `manifestIsDeployed()` before transfer |
| T-02 | Requires guardian + governance multisig env/manifest |
| T-03 | Verifies signer is current owner before each step |
| T-04 | Skips already-transferred contracts |
| T-05 | Supports `DRY_RUN` and `MANIFEST_PATH` |
| T-06 | Updates manifest `ownershipStatus: "migrated"` on success |
| T-07 | Generates `ownership-transfer-report.md` |

### Transfer order correctness

| Order | Rationale |
|-------|-----------|
| EC before modules | Guardian gets emergency control early |
| GovernanceV2 before modules | Governance owns proposal surface before executor receives modules |
| Modules to executor last | Deployer retains module admin through steps 3–7 for recovery if governance transfer succeeds but module transfer fails |

**No ambiguity** in sequence logic.

---

## Validation Script Analysis

### Ownership checks (`validateOwnershipState`)

| Phase | Contracts checked | Expected owners |
|-------|-------------------|-----------------|
| `pre` | 7 Ownable contracts | `manifest.deployer` |
| `post` | 7 Ownable contracts | Guardian / Governance / Executor per mapping |

### Immutable link checks (`validateImmutableLinks`)

| Link | Validated |
|------|-----------|
| `GovernanceV2.governanceExecutor` | ✅ |
| `GovernanceExecutorV2.governanceV2` | ✅ |
| `RulesEngineV2.recoveryCoordinator` | ✅ |
| `RecoveryCoordinatorV2.rulesEngine` | ✅ |
| `RecoveryCoordinatorV2.oracleManager` | ✅ |
| `RulesEngineV2.oracleManager` | ✅ |

### Exit codes

| Code | Meaning |
|------|---------|
| 0 | All checks pass |
| 1 | Validation failed |
| 2 | Not deployed (template manifest) |

---

## Identified Ambiguities

| ID | Ambiguity | Severity | Resolution |
|----|-----------|----------|------------|
| A-01 | User docs say "Governance Modules → Governance Safe" but modules owned by **Executor**, not Safe | Low | Clarified in STEP 43 docs — Safe owns `GovernanceV2` only |
| A-02 | `GOVERNANCE_MULTISIG` alias not read by scripts (only `*_ADDRESS`) | Low | Documented in `.env.example` |
| A-03 | `getExpectedOwner` returns `null` for unknown contracts — not hit in practice | Low | N/A |

**No blocking ambiguities** for ownership migration.

---

## Ownership Gaps

| ID | Gap | Impact | Mitigation |
|----|-----|--------|------------|
| G-01 | `GoldbitToken` not validated | Medium | Manual balance audit in step 10 runbook |
| G-02 | `RewardsManagerV2` owned by executor but no governance allowlist | High | Future executor actions; document in operations runbook |
| G-03 | `registerAssetFeed` not governable | High | Pre-migration bootstrap (`ORACLE_BOOTSTRAP_REVIEW.md`) |
| G-04 | `pauseAssetOracle` not governable | Medium | Guardian global pause |
| G-05 | No check that Guardian Safe ≠ Governance Safe | Medium | Manual verify in Safe deployment docs |
| G-06 | No validation of `ownershipMigratedAt` timestamp | Low | Manifest field informational |
| G-07 | `RecoveryCoordinatorV2` immutables not cross-checked against manifest deployer | Low | Covered by link checks |

---

## Missing Validation (recommended for future tooling — not STEP 43)

| ID | Missing check | Priority |
|----|---------------|----------|
| V-01 | `GovernanceExecutorV2` bytecode/code length | P2 |
| V-02 | Guardian address ≠ Governance address | P2 |
| V-03 | `GoldbitToken.balanceOf(deployer)` threshold alert | P3 |
| V-04 | `EmergencyController.isNormal()` at validation time | P2 |
| V-05 | Treasury wallet getters vs manifest `treasuryWallets` | P2 |
| V-06 | `GovernanceV2.timelockDuration()` expected value | P3 |
| V-07 | Post-migration: deployer `owner()` is zero on all 7 contracts | P2 |

Current validator is **sufficient** for ownership migration sign-off per STEP 41A/42 architecture.

---

## Cross-Document Consistency

| Document | Aligns with tooling |
|----------|---------------------|
| `AUTHORITY_MATRIX.md` | ✅ |
| `OWNERSHIP_TARGETS.md` | ✅ |
| `GOVERNANCE_AUTHORITY_MATRIX.md` | ✅ |
| `GOVERNANCE_MULTISIG_SPEC.md` | ✅ |
| `transfer-ownership-v2.js` | ✅ |
| `validate-ownership-v2.js` | ✅ |

---

## Sign-Off Criteria (post-migration)

```bash
npm run validate:ownership-v2
# Expected: VALIDATION: PASSED (post-migration)
# All 7 ownership checks PASS
# All 6 immutable link checks PASS
# exit code 0
```

Supplemental manual checks:

1. `EC.owner() == GUARDIAN_MULTISIG_ADDRESS`
2. `GovernanceV2.owner() == GOVERNANCE_MULTISIG_ADDRESS`
3. `OracleManagerV2.owner() == GovernanceExecutorV2`
4. Guardian Safe address ≠ Governance Safe address

---

## Related Documents

- `scripts/lib/v2-ownership.js`
- `docs/governance/OWNERSHIP_TARGETS.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` (steps 8–9)
