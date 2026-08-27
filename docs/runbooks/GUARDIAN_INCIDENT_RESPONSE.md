# Guardian Incident Response Runbook

**Version:** 1.0  
**Classification:** **LEGACY — Phase 2** (post-ownership-migration)  
**Authority:** Guardian Protocol Safe (`EmergencyController` owner, when migrated)  
**Companion:** `docs/governance/GUARDIAN_MULTISIG_SPEC.md`

> **Phase 1 note (current):** The Guardian Protocol Safe (`0x5C1D...7e2`) is **deployed infrastructure** — not an active operational committee. During Phase 1, `EmergencyController` is owned by the **deployer/founder EOA**. Emergency pause may be executed directly by the founder as contract owner.  
> **Phase 1 custody:** GBIT allocation wallets are founder-controlled and independent of `EmergencyController` pause state.

---

## Severity Levels

| Level | Definition | Response time | Guardian pause? |
|-------|------------|---------------|-----------------|
| **Critical** | Active exploit, fund loss risk, oracle manipulation in production | Immediate (< 15 min) | **Yes — now** |
| **High** | Imminent failure, partial outage, credible exploit path | < 1 hour | **Yes — likely** |
| **Medium** | Degraded service, stale feeds, non-exploitable anomaly | < 4 hours | Case-by-case |
| **Low** | Informational, testnet-only glitch, doc error | Next business day | No |

---

## Incident Response Flow

```mermaid
flowchart TD
    A[Alert / detection] --> B[Classify severity]
    B --> C{Critical or High?}
    C -->|Yes| D[Guardian activatePause]
    C -->|No| E[Monitor + investigate]
    D --> F[Notify stakeholders]
    F --> G[Investigate root cause]
    G --> H[startIncidentReview]
    H --> I[Remediate]
    I --> J{Resolved?}
    J -->|Yes| K[resumeOperations]
    J -->|No| G
    E --> L{Escalate?}
    L -->|Yes| D
    L -->|No| M[Document + close]
    K --> M
```

---

## 1. Oracle Failure

### Symptoms

- `getValidatedPrice` reverts (`ALL_ORACLES_UNAVAILABLE`, `STALE_ORACLE_DATA`)
- `getOracleHealth` — both feeds unhealthy
- Large deviation warnings in logs
- RecoveryCoordinator `PrimaryOracleUnhealthy` / `OracleDisagreement`

### Severity guide

| Condition | Severity |
|-----------|----------|
| Both feeds dead for core asset (GOLD, ETH) | **Critical** |
| Primary dead, backup healthy | **High** |
| Stale > 2× heartbeat | **High** |
| Deviation warning only, prices available | **Medium** |

### Required actions

| # | Action | Owner |
|---|--------|-------|
| 1 | Confirm `EmergencyController` state | Guardian / Ops |
| 2 | Run `getOracleHealth` per affected asset | Ops |
| 3 | If Critical/High: `activatePause` | **Guardian Safe** |
| 4 | For Pyth backup: trigger `refresh()` on adapter | Keeper / Ops |
| 5 | Notify Governance if feed address change needed | Guardian → Governance |
| 6 | Post-mortem: heartbeat vs network conditions | Ops |

### Guardian powers

- ✅ Global pause (blocks `getValidatedPrice` for consumers)
- ❌ Per-asset `pauseAssetOracle` (Executor owner — governance proposal)
- ❌ Feed swap (governance timelock)

---

## 2. Feed Manipulation

### Symptoms

- Implausible price spike/drop vs external references
- Primary/backup deviation exceeds threshold
- `OracleWarning` events with extreme `deviationBps`
- Suspected aggregator compromise

### Severity guide

| Condition | Severity |
|-----------|----------|
| Confirmed malicious price affecting live decisions | **Critical** |
| Extreme deviation, unconfirmed exploit | **High** |
| Elevated deviation within tolerance | **Medium** |

### Required actions

| # | Action | Owner |
|---|--------|-------|
| 1 | **Immediate** `activatePause` if Critical | Guardian Safe |
| 2 | Capture on-chain prices + block numbers | Ops |
| 3 | Compare to CEX/reference feeds off-chain | Security |
| 4 | If aggregator compromised: Governance emergency proposal to `updatePrimaryFeed` | Governance Safe |
| 5 | Consider per-asset pause via governance (Executor) | Governance |
| 6 | `startIncidentReview` after containment | Guardian |
| 7 | Law enforcement / vendor notification if applicable | Leadership |

---

## 3. Treasury Anomaly

### Symptoms

- Unexpected large outflow from `TreasuryManagerV2`
- `FeesDistributed` event with abnormal amounts
- Wallet address mismatch vs manifest
- ETH accumulation without expected distribution pattern

### Severity guide

| Condition | Severity |
|-----------|----------|
| Unauthorized drain or exploit | **Critical** |
| Wrong wallet configured | **High** |
| Distribution delayed / rounding anomaly | **Low** |

### Required actions

| # | Action | Owner |
|---|--------|-------|
| 1 | `activatePause` if active exploit suspected | Guardian Safe |
| 2 | Read `operationsWallet` … `growthWallet` on-chain | Ops |
| 3 | Compare to `addresses.json` treasuryWallets | Ops |
| 4 | If misconfiguration: Governance proposal `TREASURY_SET_WALLET_V1` | Governance |
| 5 | Guardian **cannot** redirect funds — pause limits further `distributeFees` | — |
| 6 | Document incident ref + timeline | Guardian |

---

## 4. Contract Pause (Global Emergency)

### When to pause

- Multi-module unexplained failures
- Coordinated attack in progress
- Deployment integrity doubt
- Any Critical severity incident

### Procedure

```solidity
// Via Guardian Safe
EmergencyController.activatePause(
    incidentReference,   // bytes32 — non-zero ticket ID
    incidentDescription // string — non-empty
);
```

| # | Step |
|---|------|
| 1 | Convene 3 Guardian signers |
| 2 | Draft Safe transaction to `activatePause` |
| 3 | Collect 3 signatures |
| 4 | Execute on Sepolia |
| 5 | Verify `currentEmergencyState() == PAUSED` (1) |
| 6 | Broadcast internal status: **PROTOCOL PAUSED** |

### During PAUSED

- Protected mutators blocked across V2
- Monitoring views available
- Governance `cancelProposal` still works
- Oracle `pauseAssetOracle` still callable by Executor owner

### Resume path

```
PAUSED → startIncidentReview() → INCIDENT_REVIEW → resumeOperations() → NORMAL
```

**No shortcut** from PAUSED directly to NORMAL.

---

## 5. Deployment Incident

### Symptoms

- Partial deploy / wrong immutable wiring
- Validation script FAIL on immutable links
- Wrong addresses in manifest
- Ownership migrated before feed registration

### Severity guide

| Condition | Severity |
|-----------|----------|
| Wrong executor wiring, live users at risk | **Critical** |
| Manifest typo, no migration yet | **Medium** |
| Stale local-v2 addresses | **Low** |

### Required actions

| # | Action | Owner |
|---|--------|-------|
| 1 | **Do not** announce deployment | Ops lead |
| 2 | If live + broken: `activatePause` if EC owned by Guardian | Guardian |
| 3 | If pre-migration: halt before step 8 | Ops |
| 4 | Follow `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md` § Deployment failure | Ops |
| 5 | Full redeploy if immutables wrong | Engineering |

### Guardian role

- Pause if protocol is live and dangerous
- Does not fix deployment — engineering redeploys

---

## 6. Ownership Incident

### Symptoms

- `validate-ownership-v2` FAIL
- Wrong multisig received ownership
- Partial migration (EC transferred, modules not)
- Deployer cannot complete migration

### Severity guide

| Condition | Severity |
|-----------|----------|
| EC owned by wrong/unreachable Safe | **Critical** |
| Module owned by wrong executor | **Critical** |
| Partial migration, recoverable | **High** |

### Required actions

| # | Action | Owner |
|---|--------|-------|
| 1 | Stop public operations announcement | Ops lead |
| 2 | `activatePause` if modules are live and state unclear | Guardian (if EC accessible) |
| 3 | Read `owner()` on all Ownable contracts | Ops |
| 4 | Compare to `docs/governance/OWNERSHIP_TARGETS.md` | Ops |
| 5 | Follow rollback plan § Ownership migration failure | Ops + signers |
| 6 | If wrong Guardian Safe: that Safe must transfer EC back | Guardian signers |

### Guardian-specific failure

| Failure | Recovery |
|---------|----------|
| EC → wrong Safe | Wrong Safe `transferOwnership(correctGuardian)` |
| EC → correct Safe, modules wrong | Governance/engineering path; Guardian may pause |
| Cannot reach 3 Guardian signers while paused | **S1** — see Safe deployment recovery doc |

---

## Communication Templates

### Internal — pause activated

```
[GOLDBIT GUARDIAN] PROTOCOL PAUSED
Severity: [Critical/High]
Incident ref: [bytes32 / ticket]
Time (UTC): [...]
Reason: [...]
Next update: [time]
Guardian Safe tx: [hash]
```

### Internal — resume

```
[GOLDBIT GUARDIAN] PROTOCOL RESUMED
Incident ref: [...]
Paused at: [...]
Resumed at: [...]
Root cause summary: [...]
Follow-up actions: [...]
```

---

## Post-Incident Requirements

| Severity | Post-mortem deadline | Attendees |
|----------|---------------------|-----------|
| Critical | 24 hours | Guardian signers, engineering, security |
| High | 48 hours | Guardian + ops |
| Medium | 1 week | Ops |
| Low | Optional | — |

Post-mortem stored offline; link incident ref to `EmergencyController` on-chain metadata.

---

## Quick Reference — Guardian Transactions

| Action | Function | From state |
|--------|----------|------------|
| Pause | `activatePause(ref, desc)` | NORMAL |
| Review | `startIncidentReview()` | PAUSED |
| Resume | `resumeOperations()` | INCIDENT_REVIEW |
| Status | `getEmergencyStatus()` | Any (view) |

---

## Related Documents

- `docs/governance/GUARDIAN_MULTISIG_SPEC.md`
- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md`
- `docs/governance/AUTHORITY_MATRIX.md`
