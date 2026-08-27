# Ownership Targets — Goldbit V2 Final Architecture

**Version:** 1.0  
**Classification:** **LEGACY — Phase 2** (post-ownership-migration)  
**Source of truth:** `scripts/lib/v2-ownership.js`, `scripts/ownership/transfer-ownership-v2.js`, `scripts/validation/validate-ownership-v2.js`  
**Status:** Deferred — applies when Phase 2 governance expansion is activated

> **Phase 1 note (current):** Ownership migration is **not required** before GBIT custody allocation (STEP 46B.4). `ownershipStatus: pending` is acceptable. GBIT custody is founder-controlled and excluded from this ownership transfer sequence.

---

## Final Ownership Architecture

```
Deployer (bootstrap only, pre-migration)
        │
        ▼ ownership:transfer-v2
        │
        ├─► Guardian Multisig ──────────► EmergencyController
        │
        ├─► Governance Multisig ────────► GovernanceV2
        │
        └─► GovernanceExecutorV2 ───────► OracleManagerV2
                                        RulesEngineV2
                                        AllocationEngineV2
                                        TreasuryManagerV2
                                        RewardsManagerV2

GoldbitToken ──► custody policy (no Ownable migration)
RecoveryCoordinatorV2 ──► immutable (no owner)
GovernanceExecutorV2 ──► immutable (no owner)
Adapters ──► immutable (no owner)
```

---

## Complete Ownership Destination Table

| Contract | Ownable? | Pre-migration owner | Post-migration owner | Transfer step (#) | Validated by |
|----------|----------|--------------------|-----------------------|-------------------|--------------|
| `GoldbitToken` | No | Deployer (100% supply) | Custody policy — not ownership | N/A | Manual balance check |
| `EmergencyController` | Yes | Deployer EOA | **Guardian Multisig** | 1 | `validate-ownership-v2` |
| `GovernanceV2` | Yes | Deployer EOA | **Governance Multisig** | 2 | `validate-ownership-v2` |
| `OracleManagerV2` | Yes | Deployer EOA | **GovernanceExecutorV2** | 3 | `validate-ownership-v2` |
| `RulesEngineV2` | Yes | Deployer EOA | **GovernanceExecutorV2** | 4 | `validate-ownership-v2` |
| `AllocationEngineV2` | Yes | Deployer EOA | **GovernanceExecutorV2** | 5 | `validate-ownership-v2` |
| `TreasuryManagerV2` | Yes | Deployer EOA | **GovernanceExecutorV2** | 6 | `validate-ownership-v2` |
| `RewardsManagerV2` | Yes | Deployer EOA | **GovernanceExecutorV2** | 7 | `validate-ownership-v2` |
| `GovernanceExecutorV2` | No | — | — (immutable) | N/A | Immutable link checks |
| `RecoveryCoordinatorV2` | No | — | — (immutable) | N/A | Immutable link checks |

---

## Transfer Script Mapping

From `OWNERSHIP_TRANSFER_SEQUENCE` in `scripts/lib/v2-ownership.js`:

```javascript
[
  { contract: "EmergencyController",     targetKey: "guardianMultisig",      label: "Guardian Multisig" },
  { contract: "GovernanceV2",            targetKey: "governanceMultisig",    label: "Governance Multisig" },
  { contract: "OracleManagerV2",         targetKey: "governanceExecutor",      label: "GovernanceExecutorV2" },
  { contract: "RulesEngineV2",           targetKey: "governanceExecutor",      label: "GovernanceExecutorV2" },
  { contract: "AllocationEngineV2",      targetKey: "governanceExecutor",      label: "GovernanceExecutorV2" },
  { contract: "TreasuryManagerV2",       targetKey: "governanceExecutor",      label: "GovernanceExecutorV2" },
  { contract: "RewardsManagerV2",        targetKey: "governanceExecutor",      label: "GovernanceExecutorV2" },
]
```

### Environment resolution

| Target key | Env variable | Manifest field |
|------------|--------------|----------------|
| `guardianMultisig` | `GUARDIAN_MULTISIG_ADDRESS` | `guardianMultisig` |
| `governanceMultisig` | `GOVERNANCE_MULTISIG_ADDRESS` | `governanceMultisig` |
| `governanceExecutor` | — | `contracts.GovernanceExecutorV2` |

---

## Validation Script Mapping

From `validate-ownership-v2.js` + `validateOwnershipState`:

### Phase: `pre` (`OWNERSHIP_PHASE=pre`)

| Contract | Expected `owner()` |
|----------|-------------------|
| EmergencyController | `manifest.deployer` |
| GovernanceV2 | `manifest.deployer` |
| OracleManagerV2 | `manifest.deployer` |
| RulesEngineV2 | `manifest.deployer` |
| AllocationEngineV2 | `manifest.deployer` |
| TreasuryManagerV2 | `manifest.deployer` |
| RewardsManagerV2 | `manifest.deployer` |

### Phase: `post` (default)

| Contract | Expected `owner()` |
|----------|-------------------|
| EmergencyController | `GUARDIAN_MULTISIG_ADDRESS` |
| GovernanceV2 | `GOVERNANCE_MULTISIG_ADDRESS` |
| OracleManagerV2 | `GovernanceExecutorV2` address |
| RulesEngineV2 | `GovernanceExecutorV2` address |
| AllocationEngineV2 | `GovernanceExecutorV2` address |
| TreasuryManagerV2 | `GovernanceExecutorV2` address |
| RewardsManagerV2 | `GovernanceExecutorV2` address |

### Immutable link checks (both phases, when deployed)

| Check | Expected |
|-------|----------|
| `GovernanceV2.governanceExecutor()` | `GovernanceExecutorV2` |
| `GovernanceExecutorV2.governanceV2()` | `GovernanceV2` |
| `RulesEngineV2.recoveryCoordinator()` | `RecoveryCoordinatorV2` |
| `RecoveryCoordinatorV2.rulesEngine()` | `RulesEngineV2` |
| `RecoveryCoordinatorV2.oracleManager()` | `OracleManagerV2` |
| `RulesEngineV2.oracleManager()` | `OracleManagerV2` |

---

## Authority Alignment

| Question | Answer |
|----------|--------|
| What does Guardian Multisig own? | **Only** `EmergencyController` |
| What does Governance Multisig own? | **Only** `GovernanceV2` |
| Who owns operational modules? | **GovernanceExecutorV2** (not a multisig directly) |
| Who controls emergency pause? | Guardian via EC ownership |
| Who controls treasury allocation? | Governance → Executor → `TreasuryManagerV2` |
| Who holds GBIT? | Founder-controlled custody wallets — see `docs/governance/TOKEN_CUSTODY_PLAN.md` |

---

## Migration Preconditions

Before `npm run ownership:transfer-v2`:

| # | Requirement |
|---|-------------|
| 1 | `manifestIsDeployed()` — all 10 contracts in manifest |
| 2 | `GUARDIAN_MULTISIG_ADDRESS` set — Guardian Safe deployed |
| 3 | `GOVERNANCE_MULTISIG_ADDRESS` set — Governance Safe deployed |
| 4 | Oracle feeds registered (pre-migration bootstrap) |
| 5 | Signer holds current `owner()` on each contract (deployer key) |
| 6 | `DRY_RUN=true` review completed |

---

## Post-Migration Manifest Fields

`addresses.json` after successful migration:

```json
{
  "ownershipStatus": "migrated",
  "ownershipMigratedAt": "<ISO8601>",
  "guardianMultisig": "<Guardian Safe>",
  "governanceMultisig": "<Governance Safe>",
  "contracts": {
    "GovernanceExecutorV2": "<executor — module owner>"
  }
}
```

---

## Contracts Explicitly Excluded from Migration

| Contract | Reason |
|----------|--------|
| `GoldbitToken` | No Ownable; custody via ERC20 transfer |
| `GovernanceExecutorV2` | Not Ownable; immutable executor |
| `RecoveryCoordinatorV2` | Not Ownable; immutable coordinator |
| `ChainlinkAdapter` | Immutable per-aggregator instance |
| `PythCacheAdapter` | Immutable per-price-id instance |

---

## Related Documents

- `docs/governance/AUTHORITY_MATRIX.md`
- `docs/governance/GUARDIAN_MULTISIG_SPEC.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` (step 8–9)
- `scripts/ownership/transfer-ownership-v2.js`
- `scripts/validation/validate-ownership-v2.js`
