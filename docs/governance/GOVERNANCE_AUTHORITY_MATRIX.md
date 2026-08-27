# Governance Authority Matrix — Goldbit V2

**Version:** 1.0  
**Date:** 2026-06-04  
**Scope:** Post-migration governance authority (STEP 43)  
**Consistency verified against:** `AUTHORITY_MATRIX.md`, `OWNERSHIP_TARGETS.md`

> Canonical contract names used throughout. `OracleManager` = `OracleManagerV2` on-chain.

---

## Architecture Summary

| Authority | Direct owner of | Indirect control |
|-----------|----------------|------------------|
| **Governance Safe (3-of-5)** | `GovernanceV2` | Modules via timelocked proposals → executor |
| **GovernanceExecutorV2** | Five operational modules | — |
| **Guardian Safe (3-of-5)** | `EmergencyController` | Global pause gating (not governance domain) |

**Important:** Governance Safe does **not** directly own Oracle, Rules, Allocation, Treasury, or Rewards. It owns `GovernanceV2`, which drives `GovernanceExecutorV2`.

---

## Contract Authority Table

| Contract | Post-migration owner | Reason | Criticality |
|----------|---------------------|--------|-------------|
| **GoldbitToken** | N/A (no Ownable; deployer/reserve custody) | Fixed-supply ERC20; no admin role. Transfers are custody policy, not governance ownership. | **High** — full supply integrity |
| **EmergencyController** | **Guardian Multisig** | Emergency pause separated from governance to prevent timelock delay during incidents. | **Critical** — global kill switch |
| **GovernanceV2** | **Governance Multisig** | Proposal lifecycle and timelock; sole entry point for protocol policy changes. | **Critical** — admin gate |
| **GovernanceExecutorV2** | N/A (immutable, not Ownable) | Executes allowlisted actions; wired at deploy; cannot receive `transferOwnership`. | **Critical** — module admin proxy |
| **OracleManagerV2** | **GovernanceExecutorV2** | Price feed registry and validation; economic security depends on correct feeds. | **Critical** — price integrity |
| **RulesEngineV2** | **GovernanceExecutorV2** | Sleeve registration and drawdown/recovery state machine inputs. | **High** — risk decisions |
| **AllocationEngineV2** | **GovernanceExecutorV2** | Target allocation BPS model; core economic parameters. | **High** — portfolio policy |
| **TreasuryManagerV2** | **GovernanceExecutorV2** | Fee routing to five wallets; treasury operations. | **High** — fund flows |
| **RewardsManagerV2** | **GovernanceExecutorV2** | Participant rewards admin; **no executor allowlist path today**. | **Medium** — ops gap |
| **RecoveryCoordinatorV2** | N/A (immutable) | Permissionless `submitAssessment`; wired at deploy. | **Medium** — recovery path |

---

## Consistency Check — vs STEP 42 Documents

| Contract | `AUTHORITY_MATRIX.md` | `OWNERSHIP_TARGETS.md` | This document | Match |
|----------|----------------------|------------------------|---------------|-------|
| GoldbitToken | Custody policy | Custody policy | Custody policy | ✅ |
| EmergencyController | Guardian Multisig | Guardian Multisig (step 1) | Guardian Multisig | ✅ |
| GovernanceV2 | Governance Multisig | Governance Multisig (step 2) | Governance Multisig | ✅ |
| GovernanceExecutorV2 | Immutable | Immutable | Immutable | ✅ |
| OracleManagerV2 | Executor | Executor (step 3) | Executor | ✅ |
| RulesEngineV2 | Executor | Executor (step 4) | Executor | ✅ |
| AllocationEngineV2 | Executor | Executor (step 5) | Executor | ✅ |
| TreasuryManagerV2 | Executor | Executor (step 6) | Executor | ✅ |
| RewardsManagerV2 | Executor | Executor (step 7) | Executor | ✅ |

**No inconsistencies detected** between STEP 42 and STEP 43 authority documentation.

---

## Governance Multisig — Effective Control Map

| Domain | Control path | Timelock? |
|--------|--------------|-----------|
| Oracle primary/backup feed | Safe → `approveProposal` → `execute` → executor → `update*Feed` | ✅ 48h default |
| Oracle heartbeat / deviation | Same path | ✅ |
| Allocation model | Same path → `updateAllocation` | ✅ |
| Treasury wallets | Same path → `set*Wallet` | ✅ |
| Rules asset registration | Same path → `registerAsset` | ✅ |
| Timelock duration | Safe → `setTimelockDuration` | ❌ (meta-governance) |
| Cancel proposal | Safe → `cancelProposal` | ❌ (available during pause) |
| Register new oracle feed | ❌ Not in allowlist | Bootstrap only |
| Rewards admin | ❌ Not in allowlist | Gap |
| Emergency pause | ❌ Guardian only | — |

---

## Criticality Definitions

| Level | Meaning |
|-------|---------|
| **Critical** | Compromise or misconfiguration threatens entire protocol safety or liveness |
| **High** | Significant economic or operational impact; requires timelock + multisig |
| **Medium** | Important but bounded impact or workaround exists |
| **Low** | Informational / immutable with no admin |

---

## Two-Safe Model

```mermaid
flowchart LR
    subgraph Emergency["Emergency lane — no timelock"]
        G[Guardian 3-of-5]
        EC[EmergencyController]
        G --> EC
    end
    subgraph Policy["Policy lane — 48h timelock"]
        Gov[Governance 3-of-5]
        GV[GovernanceV2]
        EX[Executor]
        Gov --> GV --> EX
    end
    EC -.->|pause blocks| GV
    EC -.->|pause blocks| EX
```

| Question | Answer |
|----------|--------|
| Can Governance pause? | No |
| Can Guardian change allocation? | No |
| Can Governance unpause? | No |
| Can Governance act while paused? | Cancel only |

---

## Related Documents

- `docs/governance/AUTHORITY_MATRIX.md` (combined authority — STEP 42)
- `docs/governance/OWNERSHIP_TARGETS.md`
- `docs/governance/GOVERNANCE_MULTISIG_SPEC.md`
- `docs/governance/OWNERSHIP_VALIDATION_REVIEW.md`
