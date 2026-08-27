# Authority Matrix — Goldbit V2

**Version:** 1.0  
**Date:** 2026-06-04  
**Classification:** **LEGACY — Phase 2** (post-ownership-migration target)  
**Scope:** Protocol module ownership after ownership migration

> **Phase 1 note (current):** All Ownable modules are owned by the **deployer/founder EOA** (`ownershipStatus: pending`). GBIT custody is **founder-controlled** per `docs/governance/TOKEN_CUSTODY_PLAN.md` — not governed by this matrix. Guardian/Governance Multisig rows below are **future migration targets**, not active operational authorities.  
> **Naming note:** On-chain contract names are `EmergencyController` and `GoldbitToken` (no V2 suffix).

---

## Authority Summary

| Authority | Role | Direct contract ownership |
|-----------|------|---------------------------|
| **Guardian Multisig** | Emergency protection | `EmergencyController` |
| **Governance Multisig** | Proposal lifecycle | `GovernanceV2` |
| **GovernanceExecutorV2** | Timelocked module admin execution | Five operational modules |
| **Deployer EOA** | Bootstrap only (pre-migration) | All Ownable contracts temporarily |
| **None (immutable / permissionless)** | Wired or public interfaces | Executor itself, RecoveryCoordinator, adapters, token |

---

## Contract Authority Table

| Contract | Current owner (pre-migration) | Future owner (post-migration) | Reason |
|----------|------------------------------|-------------------------------|--------|
| **GoldbitToken** | N/A — no Ownable; minted to deployer | N/A — deployer/ops custody (policy) | Fixed-supply ERC20; no admin role. Custody via `transfer()`, not ownership migration. |
| **EmergencyController** | Deployer EOA | **Guardian Multisig** | Sole emergency pause / incident lifecycle authority. Separated from governance to enable fast protective action without proposal timelock. |
| **GovernanceV2** | Deployer EOA | **Governance Multisig** | Proposal create/approve/execute/cancel/timelock. Day-to-day protocol governance. |
| **GovernanceExecutorV2** | N/A — not Ownable | N/A — immutable executor | Executes allowlisted actions when called by `GovernanceV2`. Cannot hold transferred ownership. |
| **OracleManagerV2** | Deployer EOA | **GovernanceExecutorV2** | Feed registration/updates, heartbeat, deviation, per-asset pause. Admin must follow governance timelock — not emergency multisig. |
| **RulesEngineV2** | Deployer EOA | **GovernanceExecutorV2** | Asset sleeve registration (owner); drawdown/recovery triggers are permissionless when NORMAL. |
| **AllocationEngineV2** | Deployer EOA | **GovernanceExecutorV2** | Target allocation model updates. Economic parameter changes belong to governance, not guardian. |
| **TreasuryManagerV2** | Deployer EOA | **GovernanceExecutorV2** | Wallet routing and fee distribution admin. Treasury allocation policy is governance domain. |
| **RewardsManagerV2** | Deployer EOA | **GovernanceExecutorV2** | Participant registration, balance updates, expiry. Operational rewards admin — not emergency. |
| **RecoveryCoordinatorV2** | N/A — not Ownable | N/A — immutable coordinator | `submitAssessment` is permissionless (keeper model). Wired to Rules/Oracle/EC at deploy. |
| **ChainlinkAdapter** | N/A — immutable | N/A | Per-aggregator adapter; no admin. Replace via governance oracle feed update. |
| **PythCacheAdapter** | N/A — immutable | N/A | Keeper must call `refresh()`; no Ownable. |

---

## Guardian Multisig — Effective Powers

| Power | Mechanism | Direct? |
|-------|-----------|---------|
| Global protocol pause | `EmergencyController.activatePause` | ✅ Direct owner |
| Incident review | `EmergencyController.startIncidentReview` | ✅ Direct owner |
| Resume operations | `EmergencyController.resumeOperations` | ✅ Direct owner |
| Block oracle price reads (validated) | Emergency state → `ProtocolOperationsPaused` | ✅ Indirect |
| Block treasury distributions | Emergency state gating | ✅ Indirect |
| Block governance proposals | Emergency state gating | ✅ Indirect |
| Per-asset oracle pause | `OracleManagerV2.pauseAssetOracle` | ❌ Executor owner |
| Change treasury wallets | `TreasuryManagerV2.set*Wallet` | ❌ Governance path |
| Execute governance proposals | `GovernanceV2.executeProposal` | ❌ Governance owner |
| Transfer GBIT | `GoldbitToken.transfer` | ❌ Token holder custody |

---

## Governance Multisig — Effective Powers

| Power | Mechanism |
|-------|-----------|
| Create / approve / execute proposals | `GovernanceV2` owner |
| Cancel proposals (including during pause) | `GovernanceV2` owner |
| Update timelock duration | `GovernanceV2` owner |
| Indirect module admin | Via `GovernanceExecutorV2` after timelock |

### Executor allowlist (governance-executable today)

| Action type | Module function |
|-------------|-----------------|
| `ORACLE_UPDATE_PRIMARY_V1` | `updatePrimaryFeed` |
| `ORACLE_UPDATE_BACKUP_V1` | `updateBackupFeed` |
| `ORACLE_SET_HEARTBEAT_V1` | `setHeartbeat` |
| `ORACLE_SET_DEVIATION_V1` | `setDeviationThreshold` |
| `ALLOCATION_UPDATE_V1` | `updateAllocation` |
| `TREASURY_SET_WALLET_V1` | `set*Wallet` |
| `RULES_REGISTER_ASSET_V1` | `registerAsset` |

**Not governance-executable today:** `registerAssetFeed`, `pauseAssetOracle`, RewardsManager admin.

---

## Separation of Duties

```mermaid
flowchart TB
    subgraph Guardian["Guardian Multisig"]
        EC[EmergencyController]
    end
    subgraph Governance["Governance Multisig"]
        GV[GovernanceV2]
    end
    subgraph Executor["GovernanceExecutorV2"]
        OM[OracleManagerV2]
        RE[RulesEngineV2]
        AE[AllocationEngineV2]
        TM[TreasuryManagerV2]
        RM[RewardsManagerV2]
    end
    EC -.->|pause gates| OM
    EC -.->|pause gates| RE
    EC -.->|pause gates| AE
    EC -.->|pause gates| TM
    EC -.->|pause gates| RM
    EC -.->|pause gates| GV
    GV -->|timelocked execute| Executor
```

| Principle | Implementation |
|-----------|----------------|
| Emergency speed | Guardian — no timelock on pause |
| Economic changes | Governance — 48h timelock |
| No guardian allocation | Treasury/Allocation owned by executor |
| No governance emergency bypass | Guardian cannot pause without EC ownership |

---

## Pre-Migration vs Post-Migration

| Phase | Guardian address | Effective emergency authority |
|-------|------------------|----------------------------|
| Pre-migration (deploy → step 7) | Not yet owner | Deployer owns EC — **deployer can pause** |
| Post-migration (step 8+) | Safe owns EC | **Only Guardian Safe can pause** |

**Critical transition:** After step 8 transfer #1 (`EmergencyController` → Guardian), deployer **loses** emergency control permanently unless Guardian transfers back.

---

## Related Documents

- `docs/governance/GUARDIAN_MULTISIG_SPEC.md`
- `docs/governance/OWNERSHIP_TARGETS.md`
- `scripts/lib/v2-ownership.js`
- `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`
