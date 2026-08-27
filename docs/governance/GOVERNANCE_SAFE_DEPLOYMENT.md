# Governance Safe Deployment Plan — Sepolia

**Version:** 1.0  
**Target:** Safe (Gnosis Safe) on Sepolia (`chainId` 11155111)  
**Configuration:** 5 signers, 3 confirmations  
**Status:** Planning only — **do not deploy in STEP 43**

---

## Overview

The Governance Safe becomes the on-chain owner of `GovernanceV2` after ownership migration step 8.2. It is distinct from the Guardian Safe (STEP 42).

**Prerequisite:** Governance Safe must exist before `npm run ownership:transfer-v2` (deployment sequence step 7).

---

## Pre-Deployment Checklist

| # | Item |
|---|------|
| 1 | Five signer addresses identified (≤1 overlap with Guardian Safe) |
| 2 | Signers understand 48h timelock on `GovernanceV2` |
| 3 | `GOVERNANCE_MULTISIG_ADDRESS` placeholder in `.env` |
| 4 | Guardian Safe address recorded (cross-check ≠ Governance Safe) |
| 5 | Sepolia ETH for Safe creation |

---

## Sepolia Deployment Steps

### Safe Web UI (recommended for STEP 44)

1. Open [https://app.safe.global](https://app.safe.global)
2. Network: **Sepolia**
3. **Create new Safe**
4. Add **5 owner addresses** (verify checksums)
5. Threshold: **3**
6. Confirm creation transaction
7. Record address as `GOVERNANCE_MULTISIG_ADDRESS`

### Post-deploy recording

```bash
GOVERNANCE_MULTISIG_ADDRESS=0x<SafeAddress>
GOVERNANCE_MULTISIG=0x<SafeAddress>
```

| Field | Value |
|-------|-------|
| Purpose | Governance — `GovernanceV2` owner |
| Threshold | 3 / 5 |
| Must differ from | `GUARDIAN_MULTISIG_ADDRESS` |

---

## Signer Onboarding

### Recommended signer seats

| # | Profile |
|---|---------|
| 1 | Protocol / engineering lead |
| 2 | Treasury / finance operations |
| 3 | Risk / allocation committee |
| 4 | Community or external advisor |
| 5 | Independent technical reviewer |

### Per-signer checklist

| # | Task |
|---|------|
| 1 | Dedicated EOA (not Guardian-primary key) |
| 2 | Minimal Sepolia ETH for signing |
| 3 | Safe UI / mobile onboarding |
| 4 | Review `GOVERNANCE_MULTISIG_SPEC.md` + timelock policy |
| 5 | Complete test `createProposal` drill |
| 6 | Encrypted key backup |

### Overlap policy

- **Maximum 1 signer** on both Guardian and Governance Safes.
- **Minimum 3 Governance signers** must not be Guardian signers (prevents guardian capture of governance).

---

## Threshold Configuration

| Parameter | Value |
|-----------|-------|
| Owners | 5 |
| Threshold | 3 |

### Change policy

- `changeThreshold` / `addOwner` / `removeOwner` require 3-of-5 self-transaction.
- Increasing to 4-of-5: consider for mainnet only.
- Decreasing to 2-of-5: **discouraged** — governance capture risk.

---

## Transaction Approval Process

### Off-chain (before Safe tx)

| # | Step |
|---|------|
| 1 | Publish proposal title + description + rationale |
| 2 | Engineering produces `actions[]` payload |
| 3 | Compute `actionsHash` via `computeActionsHash` or `governanceActions.js` |
| 4 | Peer review encoded params (addresses, BPS, assetIds) |
| 5 | Optional: Tenderly / fork simulation |

### On-chain Safe flow — create

```
Tx 1: GovernanceV2.createProposal("Title", "Description")
  → Collect 3/5 signatures → Execute
  → Record proposalId from event
```

### On-chain Safe flow — approve

```
Tx 2: GovernanceV2.approveProposal(proposalId, actions[])
  → actions MUST match final reviewed payload
  → Timelock starts at block.timestamp
```

### Timelock wait

```
Wait: timelockDuration (default 172800 seconds = 48h)
Verify: block.timestamp >= approvedAt + timelockDuration
```

### On-chain Safe flow — execute

```
Tx 3: GovernanceV2.executeProposal(proposalId, actions[])
  → Same actions[] as approve
  → Executor runs allowlisted module calls
```

---

## Execution Process

After `executeProposal`:

| # | Verification |
|---|--------------|
| 1 | `ProposalExecuted` event emitted |
| 2 | `ActionExecuted` events per action type |
| 3 | Read target module state (feed address, wallet, allocation BPS) |
| 4 | Document tx hashes in governance log |

---

## Signer Replacement Process

| Lost signers | Capacity | Action |
|--------------|----------|--------|
| 1 | 4 remain, 3-of-5 OK | Replace when convenient |
| 2 | 3 remain, at minimum | **Urgent** replacement |
| 3+ | Cannot reach threshold | **S1** — governance frozen |

### Replacement Safe tx

```
removeOwner(lostAddress)  [optional]
addOwner(newAddress)
```

Requires 3-of-5. Update offline registry. New signer completes onboarding.

---

## Compromised Signer Process

| Scenario | Action |
|----------|--------|
| Suspected compromise | Monitor Safe queue; rotate if confirmed |
| 1 compromised (of 5) | Remove via 3 honest signers |
| 2 compromised | **Critical** — honest 3 must remove both immediately |
| 3+ compromised | Governance Safe captured — S1 incident; Guardian may pause; plan redeploy |

### With Guardian coordination

If governance attacker + guardian attacker collude (overlapping signers):

- Document overlap policy violation
- Treat as full protocol compromise
- Guardian pause + incident review + potential redeploy

---

## Lost Signer Process

Same as Guardian model (`docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`):

- 1 lost: operational
- 2 lost: critical liveness risk
- 3+ lost: cannot govern

Governance freeze does **not** auto-pause protocol — Guardian must pause separately if needed.

---

## Verification Process

### V1 — Safe config

| Check | Expected |
|-------|----------|
| Owners | 5 |
| Threshold | 3 |
| Address ≠ Guardian Safe | true |

### V2 — Governance drill (pre-migration, optional)

If deployer still owns `GovernanceV2`:

```
createProposal("DRILL", "Safe signing test")
cancelProposal(id)
```

### V3 — Post-migration

```bash
cast call $GOVERNANCE_V2 "owner()(address)" --rpc-url $SEPOLIA_RPC_URL
# == GOVERNANCE_MULTISIG_ADDRESS
```

### V4 — End-to-end proposal (post-migration)

Execute low-risk proposal (e.g. `oracleSetDeviation` to same value) through full lifecycle.

---

## Deployment Sequence Position

| Step | Action |
|------|--------|
| 6 | Guardian Safe deploy (STEP 42) |
| **7** | **Governance Safe deploy (this document)** |
| 8.2 | `GovernanceV2` → Governance Safe |
| 8.3–8.7 | Modules → Executor |
| 9 | `validate-ownership-v2` |

---

## Related Documents

- `docs/governance/GOVERNANCE_MULTISIG_SPEC.md`
- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`
- `docs/runbooks/GOVERNANCE_OPERATIONS.md`
