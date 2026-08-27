# Sepolia Rollback & Incident Procedure

**Version:** 1.1 (revised STEP 46B.3A)  
**Applies to:** Goldbit V2 Sepolia deployment (`deployments/sepolia-v2/`)  
**Governance phase:** Phase 1 — Founder Control Model  
**Companion:** `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`

> **Phase 1 context:** Custody rollback uses founder-controlled wallets — see `docs/governance/TOKEN_TRANSFER_ROLLBACK_PLAN.md`. References to Guardian/Governance Multisig below are **LEGACY (Phase 2)** and apply only after ownership migration.

---

## Incident Classification

| Severity | Definition | Response |
|----------|------------|----------|
| S1 — Critical | Wrong multisig, failed migration mid-sequence, oracle dead | Stop public ops; execute rollback section |
| S2 — High | Partial deploy, stale feeds, validation FAIL | Contain; fix or redeploy |
| S3 — Medium | Manifest typo, verification delay | Fix off-chain; no chain rollback |
| S4 — Low | Documentation drift | Update docs |

---

## 1. Deployment Failure

### Symptoms

- `npm run deploy:sepolia-v2` throws mid-sequence
- CREATE-address prediction mismatch (RecoveryCoordinator / GovernanceExecutor immutables wrong)
- `deployment-report.md` shows FAIL rows

### Immediate actions

1. **Stop** — do not run ownership migration.
2. Capture: deployer address, last successful contract, nonce, error message.
3. Read `deployments/sepolia-v2/addresses.json` — note partial addresses.

### Recovery

| Scenario | Procedure |
|----------|-----------|
| Failed before any contract | Retry deploy from clean state |
| Failed mid-sequence (immutable mis-wire) | **Full redeploy required** — deploy fresh stack; abandon partial addresses |
| Failed after full deploy, validation FAIL | Diagnose validation row; if immutable link wrong → redeploy |
| Duplicate deploy (two stacks) | Mark old stack **deprecated** in manifest; use canonical latest only |

### Rollback

- V2 contracts are **not upgradeable** — rollback = **new deployment** + update manifests.
- No on-chain "undo" for deployed contracts.

### Post-recovery

- Reset `addresses.json` template or overwrite with new deploy output
- Re-run steps 2–4 (adapters, feeds, validation)

---

## 2. Oracle Failure

### Symptoms

- `getValidatedPrice` reverts (`ALL_ORACLES_UNAVAILABLE`, `STALE_ORACLE_DATA`)
- `getOracleHealth` shows both feeds unhealthy
- Wrong adapter wired in `registerAssetFeed`
- Pyth cache not initialized (`CacheNotInitialized`)

### Immediate actions

1. Check `EmergencyController` — must be `NORMAL` for registration and validated reads.
2. Check per-asset status — `pauseAssetOracle` may be active.
3. For Pyth backup: call `refresh()` on `PythCacheAdapter`.

### Recovery (pre-migration — deployer owns OracleManager)

| Issue | Fix |
|-------|-----|
| Wrong adapter address | `updatePrimaryFeed` / `updateBackupFeed` (deployer direct) |
| Asset not registered | `registerAssetFeed` (deployer direct) |
| Stale Chainlink | Wait for aggregator update or increase heartbeat via `setHeartbeat` |
| Stale Pyth | Run keeper `refresh()` |
| Broken adapter contract | Deploy new adapter → update feed pointer |

### Recovery (post-migration — executor owns OracleManager)

| Issue | Fix |
|-------|-----|
| Update feeds / heartbeat | Governance proposal → executor (action types 1–4) |
| Register **new** asset | ❌ Not available without contract patch — see `ORACLE_BOOTSTRAP_REVIEW.md` |
| Per-asset pause | OracleManager owner (executor) — `pauseAssetOracle` not in executor allowlist; requires patch or guardian global pause |

### Rollback

- Pre-migration: redeploy adapters and re-register feeds.
- Post-migration: governance vote to update feeds; cannot unregister assets (no delete function).

---

## 3. Ownership Migration Failure

### Symptoms

- `transfer-ownership-v2.js` throws mid-sequence
- Signer is not current owner
- Wrong multisig address in env
- `validate-ownership-v2` FAIL post-migration

### Immediate actions

1. **Stop** — do not announce deployment.
2. Read `ownership-transfer-report.md` — identify last SUCCESS / SKIPPED step.
3. On-chain: call `owner()` on each contract in sequence.

### Partial migration state

| Completed steps | State | Deployer can still… |
|-----------------|-------|---------------------|
| 1 only | EC → Guardian | Own modules + Governance; **cannot** global pause |
| 1–2 | EC + Gov → multisigs | Own modules; **cannot** create proposals without governance Safe |
| 1–2, failed at 3 | Modules still deployer | Register feeds (if not done); retry migration |
| 1–7 complete | Full migration | **Nothing** admin — deployer lost all module ownership |

### Recovery

| Scenario | Procedure |
|----------|-----------|
| Failed before any transfer | Fix env; retry `DRY_RUN=true` then live |
| Failed mid-sequence | Resume script — skips already-transferred contracts if owner matches target |
| Wrong guardian address | Guardian Safe must `transferOwnership` back to deployer on EC; fix env; retry |
| Wrong governance address | Governance Safe transfers `GovernanceV2` back to deployer |
| Wrong executor target (modules) | Each module owner (executor) must transfer back — **executor is not Ownable** — requires governance Safe to execute module `transferOwnership` via direct Safe tx to each module if executor somehow owned them incorrectly |

**Critical:** If modules transferred to wrong executor address, recovery requires that address to transfer ownership — may be **irrecoverable** if wrong address is EOA without key.

### Rollback (manual)

```
For each contract still owned by deployer: no action needed.
For each contract owned by wrong multisig:
  1. Multisig executes transferOwnership(correctAddress) or transferOwnership(deployer)
  2. Re-run validate-ownership-v2
For each module owned by GovernanceExecutorV2:
  GovernanceExecutor cannot transfer — must deploy new stack if executor is wrong contract
```

### Prevention

- Always `DRY_RUN=true` first
- Verify multisig addresses with `cast code` / Etherscan
- Triple-check `GUARDIAN_MULTISIG_ADDRESS` and `GOVERNANCE_MULTISIG_ADDRESS`

---

## 4. Misconfigured Multisig

### Symptoms

- Safe threshold not reachable
- Wrong signer set
- Safe deployed on wrong chain
- Typo in address (checksum / copy error)

### Detection

- `validate-ownership-v2` FAIL on `*.owner` checks
- Cannot execute `activatePause` or `createProposal`

### Recovery

| Phase | Action |
|-------|--------|
| Pre-migration | Fix `.env`; do not migrate until Safe tested |
| Post-migration (wrong address) | See section 3 — multisig transfer back |
| Post-migration (unreachable Safe) | **S1 incident** — may require redeploy of full stack |

### Test before migration

1. Safe executes dummy ETH transfer
2. All signers confirm they can reach threshold
3. Document Safe address in offline runbook

---

## 5. Emergency Pause

### Purpose

Halt protocol operations during incident.

### Who can pause

| Control | Phase 1 (current) | Phase 2 (LEGACY — after migration) |
|---------|-------------------|-------------------------------------|
| Global pause (`activatePause`) | **Deployer/founder EOA** (owns `EmergencyController`) | Guardian Protocol Safe |
| Per-asset oracle pause | Deployer/founder EOA (owns `OracleManagerV2`) | GovernanceExecutorV2 owner path |
| Governance cancel | Deployer/founder EOA (owns `GovernanceV2`) | Governance Protocol Safe |

### Procedure (global pause)

```
Guardian Safe → EmergencyController.activatePause(incidentRef, description)
```

State: `NORMAL` → `PAUSED`

### Incident review

```
Guardian Safe → EmergencyController.startIncidentReview()
```

State: `PAUSED` → `INCIDENT_REVIEW`

### Resume

```
Guardian Safe → EmergencyController.resumeOperations()
```

State: `INCIDENT_REVIEW` → `NORMAL`

### During pause

- Protected mutators revert `ProtocolOperationsPaused`
- Monitoring views remain available
- `cancelProposal` on governance still works
- `pauseAssetOracle` on oracle still works (owner only)

### Rollback from erroneous pause

- Complete incident review workflow → `resumeOperations`
- No shortcut from `PAUSED` → `NORMAL` (must go through `INCIDENT_REVIEW`)

---

## 6. Validation Failure

### Symptoms

- `npm run validate:ownership-v2` exit code `1`
- Specific `[FAIL]` lines in output

### Triage

| Failed check | Likely cause |
|--------------|--------------|
| `EmergencyController.owner` | Migration incomplete or wrong guardian |
| `GovernanceV2.owner` | Wrong governance multisig |
| `OracleManagerV2.owner` | Module not transferred to executor |
| `GovernanceV2.governanceExecutor` | Deploy mis-wire — **redeploy** |
| `RulesEngineV2.recoveryCoordinator` | Deploy mis-wire — **redeploy** |

### Recovery

1. Map each FAIL to migration step (see deployment sequence step 8).
2. If ownership mismatch only → manual `transferOwnership` or re-run migration script.
3. If immutable link FAIL → **redeploy** — immutables cannot be fixed.

### Sign-off gate

**Do not proceed to public announcement until:**

```bash
npm run validate:ownership-v2
# exit code 0, all checks PASS
```

---

## 7. General Recovery Procedure

```mermaid
flowchart TD
    A[Incident detected] --> B{Severity?}
    B -->|S1| C[Stop public ops]
    C --> D[Classify: deploy / oracle / ownership / validation]
    D --> E{Immutable broken?}
    E -->|Yes| F[Full redeploy]
    E -->|No| G[Targeted fix per section above]
    G --> H[Re-validate]
    F --> H
    H --> I{PASS?}
    I -->|Yes| J[Document incident + resume]
    I -->|No| D
```

### Communication template

```
Incident: [ID]
Severity: [S1–S4]
Detected: [timestamp]
Affected contracts: [list]
Root cause: [tbd]
Chain state: [NORMAL / PAUSED / INCIDENT_REVIEW]
Action taken: [rollback section reference]
Next step: [redeploy / governance fix / resume]
```

### Artifacts to preserve

- `addresses.json` (all versions)
- `deployment-report.md`
- `ownership-transfer-report.md`
- Transaction hashes from migration
- Validation script output (stdout)

---

## Related Documents

- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`
- `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`
- `docs/governance/TOKEN_CUSTODY_PLAN.md` (canonical)
- `docs/governance/TOKEN_TRANSFER_ROLLBACK_PLAN.md` (GBIT custody rollback)
- `docs/reviews/TOKEN_CUSTODY_PLAN.md` (SUPERSEDED — historical)
- `scripts/ownership/transfer-ownership-v2.js`
- `scripts/validation/validate-ownership-v2.js`
