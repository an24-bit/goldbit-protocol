# Governance Multisig Specification — Goldbit V2

**Version:** 1.0  
**Status:** Planning (STEP 43) — not deployed  
**On-chain target:** `GovernanceV2` owner  
**Off-chain implementation:** Safe (Gnosis Safe) on Sepolia  
**Companion:** Guardian spec — `docs/governance/GUARDIAN_MULTISIG_SPEC.md`

---

## Purpose

The Governance Multisig is Goldbit V2's **protocol administration authority**. It controls the on-chain proposal lifecycle and, through `GovernanceExecutorV2`, all timelocked changes to oracle configuration, allocation models, treasury routing, and rules-engine asset registration.

The Governance Safe is the **direct owner** of `GovernanceV2` only. Operational modules are owned by the immutable `GovernanceExecutorV2`, which executes **proposal-bound, allowlisted actions** after the 48-hour timelock.

---

## Responsibilities

| Area | Governance responsibility |
|------|---------------------------|
| **Proposal lifecycle** | Create, approve, execute, and cancel governance proposals |
| **Timelock policy** | Maintain and update `timelockDuration` when appropriate |
| **Oracle administration** | Approve feed updates, heartbeat, deviation threshold via proposals |
| **Allocation policy** | Approve target allocation model changes |
| **Treasury routing** | Approve treasury wallet address updates |
| **Rules registration** | Approve new asset sleeves in `RulesEngineV2` |
| **Incident cooperation** | Cancel stale proposals during Guardian pause; coordinate remediation proposals after resume |
| **Signer hygiene** | Maintain key security distinct from Guardian signers |

### Out of scope

| Area | Authority |
|------|-----------|
| Emergency global pause | Guardian Multisig |
| `EmergencyController` ownership | Guardian Multisig |
| Direct module `onlyOwner` calls | GovernanceExecutorV2 (via proposals only) |
| GBIT token custody | Operational policy |
| Protocol upgrades | N/A — V2 is non-proxy |
| Recovery assessment submission | Permissionless keeper on `RecoveryCoordinatorV2` |

---

## Authority Boundaries

```mermaid
flowchart TB
    GS[Governance Safe 3-of-5]
    GV[GovernanceV2]
    EX[GovernanceExecutorV2]
    MOD[Oracle Rules Allocation Treasury Rewards]
    GU[Guardian Safe 3-of-5]
    EC[EmergencyController]

    GS -->|owns| GV
    GV -->|timelocked execute| EX
    EX -->|owns| MOD
    GU -->|owns| EC
    EC -.->|gates when not NORMAL| GV
    EC -.->|gates when not NORMAL| MOD
```

| Boundary | Rule |
|----------|------|
| Governance ↔ Guardian | Separate Safes; distinct signer sets recommended |
| Governance ↔ Modules | No direct ownership; always via executor + timelock |
| Guardian ↔ Modules | No ownership; indirect pause only via EC |
| Executor ↔ Governance | Executor only accepts calls from `GovernanceV2` |

---

## Governance Powers

### Direct (via `GovernanceV2` ownership)

| Function | Gating | Timelock |
|----------|--------|----------|
| `createProposal(title, description)` | `whenOperationsActive` | No |
| `approveProposal(id, actions)` | `whenOperationsActive` | Starts timelock |
| `executeProposal(id, actions)` | `whenOperationsActive` | After timelock expires |
| `cancelProposal(id)` | **Not** gated by pause | No |
| `setTimelockDuration(duration)` | `whenOperationsActive` | No |

Default timelock: **48 hours** (`DEFAULT_TIMELOCK_DURATION`).

### Indirect (via `GovernanceExecutorV2` after execution)

| Action type | Effect |
|-------------|--------|
| `ORACLE_UPDATE_PRIMARY_V1` (1) | `OracleManagerV2.updatePrimaryFeed` |
| `ORACLE_UPDATE_BACKUP_V1` (2) | `OracleManagerV2.updateBackupFeed` |
| `ORACLE_SET_HEARTBEAT_V1` (3) | `OracleManagerV2.setHeartbeat` |
| `ORACLE_SET_DEVIATION_V1` (4) | `OracleManagerV2.setDeviationThreshold` |
| `ALLOCATION_UPDATE_V1` (5) | `AllocationEngineV2.updateAllocation` |
| `TREASURY_SET_WALLET_V1` (6) | `TreasuryManagerV2.set*Wallet` |
| `RULES_REGISTER_ASSET_V1` (7) | `RulesEngineV2.registerAsset` |

### Not governable today (documented gaps)

| Function | Owner | Gap |
|----------|-------|-----|
| `registerAssetFeed` | OracleManager (executor) | Not in allowlist — bootstrap pre-migration |
| `pauseAssetOracle` / `unpauseAssetOracle` | OracleManager (executor) | Not in allowlist |
| `RewardsManagerV2` admin | Executor | Not in allowlist |

---

## Limitations

1. **Cannot pause protocol** — Guardian owns `EmergencyController`.
2. **Cannot bypass timelock** — `executeProposal` reverts until `approvedAt + timelockDuration`.
3. **Cannot execute unbound actions** — `actionsHash` must match approved payload.
4. **Cannot call modules directly** — Safe is not module owner; executor is.
5. **Blocked during global pause** — create/approve/execute/timelock update revert; cancel still works.
6. **No token admin** — `GoldbitToken` has no governance hook.
7. **Immutable executor wiring** — Cannot add modules or action types without redeploy.

---

## Operational Procedures

### Standard proposal lifecycle

```
1. Draft proposal (off-chain review)
2. createProposal(title, description)     → PROPOSED
3. approveProposal(id, actions[])         → APPROVED (timelock starts)
4. Wait timelockDuration (default 48h)
5. executeProposal(id, actions[])         → EXECUTED (executor runs actions)
```

### Safe transaction pattern

Each governance step is a **separate Safe transaction** requiring 3-of-5 signatures:

```
Governance Safe → GovernanceV2.createProposal(...)
Governance Safe → GovernanceV2.approveProposal(id, actions)
  [wait 48h]
Governance Safe → GovernanceV2.executeProposal(id, actions)
```

### Action hash binding

At `approveProposal`, actions are hashed with `keccak256(abi.encode(actions))`. `executeProposal` must pass **identical** `actions` array or execution reverts `ActionsHashMismatch`.

Use `GovernanceExecutorV2.computeActionsHash(actions)` or `test/helpers/governanceActions.js` off-chain before approval.

---

## Voting Procedures

Goldbit V2 v1 uses **founder-controlled governance** (`onlyOwner` on `GovernanceV2`) — the Governance Safe **is** the voter. There is no on-chain token voting yet (storage reserved for future DAO).

### Off-chain voting workflow (recommended)

| Phase | Process |
|-------|---------|
| **Discussion** | Forum / internal doc; minimum 24h for non-urgent changes |
| **Draft** | Engineering prepares `actions[]` + simulation on fork |
| **Review** | 2+ independent reviewers verify action types and encoded params |
| **Safe approval #1** | 3 signers approve `createProposal` |
| **Safe approval #2** | 3 signers approve `approveProposal` with bound actions |
| **Timelock** | 48h public delay (testnet: may shorten via `setTimelockDuration` proposal) |
| **Execution** | 3 signers approve `executeProposal` after timelock |
| **Verification** | Read on-chain state; compare to expected outcome |

### Cancellation

Any time before execution (including during Guardian pause):

```
Governance Safe → GovernanceV2.cancelProposal(id)
```

Use to abort flawed proposals without waiting for timelock expiry.

---

## Emergency Interaction with Guardian

| Scenario | Guardian | Governance |
|----------|----------|------------|
| Active exploit | `activatePause` | Cannot create/approve/execute; **can cancel** pending proposals |
| Investigation | `startIncidentReview` | Prepare remediation proposal off-chain |
| Remediation needed | May still be paused | Queue proposal; execute after `resumeOperations` |
| Resume | `resumeOperations` | Resume normal proposal flow |
| Oracle feed fix during pause | — | Cancel bad proposal; submit new one after resume |

### Coordination protocol

1. Guardian pauses → Governance cancels in-flight proposals if actions are unsafe.
2. Joint incident channel (Guardian + Governance signers).
3. Governance drafts fix proposal while Guardian holds pause.
4. Guardian resumes → Governance executes pre-approved remediation after timelock (or expedited if timelock already elapsed during pause).

**Note:** Timelock clock runs during pause. A proposal approved before pause may become executable while still paused — `executeProposal` will revert `ProtocolOperationsPaused` until resume.

---

## Recommended Configuration

| Parameter | Value | Rationale |
|-----------|-------|-----------|
| **Signers** | **5** | Matches Guardian; sufficient diversity for protocol admin |
| **Threshold** | **3** | 60% quorum — deliberate changes without 5-of-5 paralysis |

### Why 5 signers

- Parity with Guardian architecture for operational symmetry.
- Separates protocol **policy** (Governance) from **protection** (Guardian) across different signer groups.
- Room for engineering, treasury, legal, community, and independent seats.

### Why 3-of-5

- Prevents single-key governance capture.
- Allows execution if two signers unavailable (unlike 4-of-5).
- Stricter than 2-of-5 — economic parameter changes warrant higher bar than casual ops.
- Aligns with Guardian threshold for consistent operator training.

### Signer separation from Guardian

| Policy | Recommendation |
|--------|----------------|
| Max overlap | ≤1 signer may sit on both Safes |
| Deployer | Must not be Governance signer post-migration |
| Guardian majority | Must not control Governance threshold (3+) |

---

## Environment Reference

```bash
GOVERNANCE_MULTISIG_ADDRESS=0x...
GOVERNANCE_MULTISIG=0x...          # alias — scripts read *_ADDRESS
```

Recorded in `deployments/sepolia-v2/addresses.json` → `governanceMultisig`.

---

## Related Documents

- `docs/governance/GOVERNANCE_AUTHORITY_MATRIX.md`
- `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md`
- `docs/governance/OWNERSHIP_TARGETS.md`
- `docs/runbooks/GOVERNANCE_OPERATIONS.md`
- `docs/reviews/GOVERNANCE_SECURITY_REVIEW.md`
