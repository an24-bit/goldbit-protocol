# Governance Operations Runbook

**Version:** 1.0  
**Classification:** **LEGACY — Phase 2** (post-ownership-migration)  
**Authority:** Governance Protocol Safe (`GovernanceV2` owner, when migrated)  
**Executor:** `GovernanceExecutorV2`  
**Default timelock:** 48 hours

> **Phase 1 note (current):** Goldbit is founder-led. There is **no operational governance committee** and **no active Governance Multisig** during Phase 1. Module admin is held by the deployer/founder EOA (`ownershipStatus: pending`). This runbook applies **only after Phase 2 governance expansion and ownership migration** are activated.  
> **Phase 1 custody:** See `docs/governance/TOKEN_CUSTODY_PLAN.md` and `docs/governance/ALLOCATION_RELEASE_REGISTER.md`.

---

## Overview

All governed protocol changes follow:

```
Draft → Review → createProposal → approveProposal → [timelock] → executeProposal → Verify
```

Reference encoder: `test/helpers/governanceActions.js`

---

## Change Approval Workflow

| Stage | Owner | Output |
|-------|-------|--------|
| **Draft** | Engineering / proposer | `actions[]`, title, description |
| **Technical review** | 2+ reviewers | Simulation report |
| **Governance review** | Signers (off-chain) | Approval to submit Safe txs |
| **On-chain propose** | Governance Safe 3-of-5 | `proposalId` |
| **On-chain approve** | Governance Safe 3-of-5 | `actionsHash` bound, timelock starts |
| **Timelock** | Protocol | 48h wait (or configured duration) |
| **Execute** | Governance Safe 3-of-5 | Module state updated |
| **Post-verify** | Ops | On-chain read + governance log |

### Cancellation (any time pre-execution)

```
Governance Safe → GovernanceV2.cancelProposal(proposalId)
```

Available **during Guardian pause** — use to abort unsafe pending proposals.

---

## Execution Workflow

### Step 1 — Build actions

```javascript
// Example: update treasury operations wallet
const { treasurySetWallet } = require("./test/helpers/governanceActions");

const actions = [
  treasurySetWallet(0, "0xNewOpsWallet"),  // 0=ops, 1=dev, 2=emergency, 3=insurance, 4=growth
];
```

### Step 2 — Hash verification

```javascript
const { actionsHash } = require("./test/helpers/governanceActions");
const hash = actionsHash(actions);
// Must match on-chain after approveProposal
```

### Step 3 — Safe transactions

| Order | Call | When |
|-------|------|------|
| 1 | `createProposal(title, desc)` | Day 0 |
| 2 | `approveProposal(id, actions)` | After review |
| 3 | `executeProposal(id, actions)` | After timelock |

### Step 4 — Confirm execution

- `getProposal(id)` → status `EXECUTED`
- Module getters reflect new state

---

## Validation Workflow

| Check | Method |
|-------|--------|
| Proposal status | `GovernanceV2.getProposal(proposalId)` |
| Actions hash | `getProposalActionsHash(proposalId)` vs off-chain hash |
| Module state | Target contract view functions |
| Ownership unchanged | `npm run validate:ownership-v2` (post-migration) |
| Emergency state | `EmergencyController.isNormal()` before execute |

---

## Parameter Updates

### Allocation model (`ALLOCATION_UPDATE_V1`)

| Field | Constraint |
|-------|------------|
| `goldBps + sovereignBps + usdcBps + cryptoBps + metalsBps` | Must equal `10000` |

```javascript
const { allocationUpdate } = require("./test/helpers/governanceActions");

allocationUpdate({
  goldBps: 3000,
  sovereignBps: 2000,
  usdcBps: 2500,
  cryptoBps: 1500,
  metalsBps: 1000,
});
```

**Pre-check:** Sum BPS. **Post-check:** `AllocationEngineV2.getTotalAllocation() == 10000`.

### Timelock duration

Direct `GovernanceV2.setTimelockDuration(seconds)` — not via executor.

| Policy | Recommendation |
|--------|----------------|
| Sepolia testnet | May reduce for testing (e.g. 1h) via dedicated proposal |
| Production | ≥ 48h |

---

## Treasury Actions

### Wallet update (`TREASURY_SET_WALLET_V1`)

| walletType | Wallet |
|------------|--------|
| 0 | Operations |
| 1 | Development |
| 2 | Emergency |
| 3 | Insurance |
| 4 | Growth |

```javascript
treasurySetWallet(0, newOpsAddress);
```

**Pre-check:** Address is correct network, not zero, not duplicate of other wallets.  
**Post-check:** `TreasuryManagerV2.operationsWallet()` (etc.)

### Fee distribution

`TreasuryManagerV2.distributeFees()` is **not** governance-allowlisted — callable by anyone when NORMAL. No proposal required.

---

## Oracle Actions

### Update primary feed (`ORACLE_UPDATE_PRIMARY_V1`)

```javascript
const { oracleUpdatePrimary } = require("./test/helpers/governanceActions");
const assetId = ethers.keccak256(ethers.toUtf8Bytes("GOLD"));

oracleUpdatePrimary(assetId, newAdapterAddress);
```

**Pre-check:** Adapter deployed, `getPriceData()` healthy.  
**Post-check:** `OracleManagerV2.getAssetFeedConfig(assetId).primaryFeed`

### Update backup feed (`ORACLE_UPDATE_BACKUP_V1`)

Same pattern with `oracleUpdateBackup`.

### Set heartbeat (`ORACLE_SET_HEARTBEAT_V1`)

Bounds: **60s – 7 days** (enforced by executor).

```javascript
oracleSetHeartbeat(assetId, 3600);
```

### Set deviation threshold (`ORACLE_SET_DEVIATION_V1`)

```javascript
oracleSetDeviation(500);  // bps, max 10000
```

### Not governable (gaps)

| Action | Workaround |
|--------|------------|
| `registerAssetFeed` | Pre-migration bootstrap only |
| `pauseAssetOracle` | No executor path — request Guardian global pause |
| `unpauseAssetOracle` | No executor path — operational gap |

---

## Protocol Configuration

### Rules engine — register asset (`RULES_REGISTER_ASSET_V1`)

**Prerequisite:** Asset already registered in `OracleManagerV2`.

```javascript
const { rulesRegisterAsset } = require("./test/helpers/governanceActions");
rulesRegisterAsset(assetId, initialHighWaterMark);
```

**Pre-check:** `oracleManager.isAssetRegistered(assetId)`.  
**Post-check:** `rulesEngine.getSleeveRecord(assetId)`.

### Rewards manager

| Function | Governable? |
|----------|-------------|
| `registerParticipant` | ❌ No allowlist |
| `updateRewardBalance` | ❌ |
| `expireParticipant` | ❌ |

**Gap:** Requires future executor action types or direct executor EOA calls (executor is not Ownable — **blocked today post-migration**). Document as known limitation.

---

## Emergency Cooperation with Guardian

| Phase | Governance action | Guardian action |
|-------|-------------------|-----------------|
| **Detection** | Pause proposal pipeline | Assess + `activatePause` if needed |
| **Containment** | `cancelProposal` on risky pending items | Hold pause |
| **Analysis** | Draft remediation `actions[]` | `startIncidentReview` |
| **Remediation** | `approveProposal` (if NORMAL) or wait | — |
| **Resume** | `executeProposal` after timelock + resume | `resumeOperations` |

### Timelock during pause

- Timelock **continues** during pause.
- `executeProposal` **reverts** until `EmergencyController` is NORMAL.
- Sequence: Guardian resumes → Governance executes (if timelock expired).

### Communication

Use shared incident channel per `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md` templates.

---

## Proposal Templates

### Oracle feed migration

```
Title: "Update GOLD primary feed to Chainlink adapter v2"
Description: "Migrates primary feed after adapter redeploy. Backup unchanged."
Actions: [oracleUpdatePrimary(ASSET_GOLD, newAdapter)]
```

### Treasury wallet rotation

```
Title: "Rotate operations treasury wallet"
Description: "Moves ops wallet to new institutional address per custody policy."
Actions: [treasurySetWallet(0, newWallet)]
```

### Allocation rebalance policy

```
Title: "Update target allocation model Q3"
Description: "Adjusts BPS weights per risk committee vote DD-YYYY-MM-DD."
Actions: [allocationUpdate({...})]
```

---

## Checklist — Before Every Execution

| # | Check |
|---|-------|
| 1 | `EmergencyController.isNormal() == true` |
| 2 | Timelock expired |
| 3 | `actions[]` identical to approved set |
| 4 | Proposal status == APPROVED |
| 5 | 3 Governance signers available |
| 6 | Post-execution verification plan ready |

---

## Related Documents

- `docs/governance/GOVERNANCE_MULTISIG_SPEC.md`
- `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md`
- `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`
- `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`
- `test/helpers/governanceActions.js`
