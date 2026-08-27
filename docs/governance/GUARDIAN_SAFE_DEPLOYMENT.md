# Guardian Safe Deployment Plan — Sepolia

**Version:** 1.0  
**Target:** Safe (Gnosis Safe) on Sepolia (`chainId` 11155111)  
**Configuration:** 5 signers, 3 confirmations  
**Status:** Planning only — **do not deploy in STEP 42**

---

## Overview

The Guardian Safe becomes the on-chain owner of `EmergencyController` after ownership migration step 8.1. This document covers Safe creation, signer onboarding, and lifecycle procedures.

**Prerequisite chain order:** Guardian Safe must exist **before** `npm run ownership:transfer-v2` (deployment sequence step 6).

---

## Pre-Deployment Checklist

| # | Item | Owner |
|---|------|-------|
| 1 | Five signer addresses identified and verified | Security lead |
| 2 | Hardware wallets or institutional keys provisioned | Each signer |
| 3 | Signer contact tree documented (offline) | Operations |
| 4 | No signer overlap with Governance Safe majority | Security lead |
| 5 | `GUARDIAN_MULTISIG_ADDRESS` placeholder in `.env` | DevOps |
| 6 | Sepolia ETH allocated for Safe deploy (~0.01 ETH) | DevOps |

---

## Sepolia Deployment Steps

### Option A — Safe Web UI (recommended for STEP 43)

1. Navigate to [https://app.safe.global](https://app.safe.global)
2. Connect wallet (use a **non-deployer** setup wallet if possible)
3. Select network: **Sepolia**
4. Click **Create new Safe**
5. **Add owners (5):**
   - Enter each signer EOA address
   - Verify checksum matches offline record
6. **Set threshold:** `3`
7. Review summary → **Create**
8. Confirm creation transaction on Sepolia
9. **Record Safe address** — this is `GUARDIAN_MULTISIG_ADDRESS`

### Option B — Safe CLI / SDK (automation path)

```bash
# Illustrative — execute in STEP 43 with approved tooling
# safe deploy --network sepolia --owners 0x...,0x...,0x...,0x...,0x... --threshold 3
```

Document exact command in STEP 43 automation if chosen.

### Post-deploy recording

```bash
# .env
GUARDIAN_MULTISIG_ADDRESS=0x<SafeAddress>
GUARDIAN_MULTISIG=0x<SafeAddress>
```

Update offline registry:

| Field | Value |
|-------|-------|
| Safe address | `0x...` |
| Network | Sepolia |
| Threshold | 3 / 5 |
| Deploy tx hash | `0x...` |
| Deploy date | YYYY-MM-DD |
| Purpose | Guardian — EmergencyController owner |

---

## Signer Onboarding

### Per-signer checklist

| # | Task |
|---|------|
| 1 | Generate or provision dedicated EOA (not shared with Governance Safe) |
| 2 | Fund with minimal Sepolia ETH for signing (~0.005 ETH) |
| 3 | Add as Safe owner during creation (or via `addOwner` later — requires 3-of-5) |
| 4 | Complete test signature (see Verification) |
| 5 | Store encrypted backup of seed phrase / hardware recovery |
| 6 | Sign Guardian signer policy acknowledgment (offline) |

### Signer registry (offline template)

```
Signer 1: [name] — [role] — [address] — [HW? Y/N] — [timezone]
Signer 2: ...
Signer 3: ...
Signer 4: ...
Signer 5: ...
```

**Never commit signer identities or addresses to public repos if operational security policy forbids it.** Use encrypted ops vault.

---

## Threshold Configuration

| Parameter | Value | Change process |
|-----------|-------|----------------|
| Owners | 5 | `addOwner` / `removeOwner` — requires 3-of-5 |
| Threshold | 3 | `changeThreshold` — requires 3-of-5 |

### Threshold change policy

- **Increase threshold (e.g. 3→4):** Consider after mainnet promotion; reduces liveness.
- **Decrease threshold (e.g. 3→2):** Discouraged — increases compromise risk.
- Any change requires Guardian Safe self-transaction with post-change test pause drill.

---

## Verification Process

### V1 — Safe configuration verify (post-create)

| Check | Method | Expected |
|-------|--------|----------|
| Owner count | Safe UI → Settings → Owners | 5 |
| Threshold | Safe UI → Settings | 3 |
| Chain | Etherscan Sepolia | `chainId 11155111` |
| Code | `cast code $GUARDIAN_MULTISIG_ADDRESS` | Non-empty (proxy) |

### V2 — Signing drill (before ownership migration)

Execute **zero-value self-transfer** or dummy transaction:

```
Safe → Safe (0 ETH transfer)
```

Confirms:

- 3 signers can collect signatures
- Remaining 2 unavailable signers do not block execution
- Signers understand Safe UI / mobile app

### V3 — Emergency dry-run (recommended, optional on testnet)

**Only if protocol deployed and deployer still owns EC:**

```
Safe → EmergencyController.activatePause(testRef, "DRILL")
→ startIncidentReview()
→ resumeOperations()
```

If EC not yet owned by Safe, skip until post-migration validation window with coordination.

### V4 — Post-migration verify

```bash
cast call $EMERGENCY_CONTROLLER "owner()(address)" --rpc-url $SEPOLIA_RPC_URL
# Must equal GUARDIAN_MULTISIG_ADDRESS
```

---

## Recovery Process

### Safe unreachable (UI down)

- Use Safe mobile app or alternative client
- Signers can collect signatures off-chain and submit via any Safe interface
- Last resort: `execTransaction` via Safe contract directly with collected signatures

### Wrong address recorded in `.env`

1. **Before migration:** Update `.env` with correct Safe address; re-verify.
2. **After migration to wrong address:** See `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md` § Misconfigured Multisig — may require wrong Safe to transfer EC back.

### Protocol paused, cannot reach 3 signers

- **S1 incident** — escalate via signer contact tree
- If <3 signers available: protocol remains paused until quorum restored
- Document why 2-of-5 is not used — liveness vs security tradeoff accepted

---

## Lost Signer Process

| Scenario | Action |
|----------|--------|
| 1 signer lost (4 remain) | No on-chain action — still 3-of-5 capable |
| 2 signers lost (3 remain) | **Critical** — at minimum quorum; replace lost signers urgently |
| 3+ signers lost | **S1** — cannot execute; protocol pause cannot be resolved via Guardian |

### Replacement procedure

1. Remaining signers convene (need 3-of-5)
2. Safe transaction: `removeOwner(lostAddress)` + `addOwner(replacementAddress)` (can batch)
3. Update offline signer registry
4. New signer completes onboarding checklist
5. Execute signing drill

**Do not** lower threshold to compensate for lost signer without security review.

---

## Compromised Signer Process

| Severity | Indicators | Action |
|----------|------------|--------|
| Suspected | Phishing attempt, device theft report | Rotate signer key; monitor Safe tx queue |
| Confirmed | Unauthorized signature attempt, malicious tx proposed | **Immediate** `removeOwner` via 3-of-4 remaining |

### Confirmed compromise runbook

1. **If protocol NORMAL:** Remaining signers remove compromised owner (3-of-5 tx).
2. **If attacker has 3+ keys:** Guardian Safe is fully compromised — invoke `SEPOLIA_ROLLBACK_PLAN` S1; consider governance pause coordination; plan redeploy.
3. Rotate all signer credentials if collusion suspected.
4. Post-mortem within 24h.

### With only 2 compromised (of 5)

- Attacker cannot reach 3-of-5 alone
- Remove both via honest 3 signers
- No protocol pause required unless incident active

---

## Deployment Sequence (Guardian-specific)

Integrates with `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`:

| Order | Step | Guardian action |
|-------|------|-----------------|
| 1 | Protocol deploy | None |
| 2–4 | Adapters + feeds | Monitor only |
| 5 | Treasury config | None |
| **6** | **Configure Guardian Safe** | **Deploy Safe (this document)** |
| 7 | Configure Governance Safe | Parallel — independent |
| 8.1 | Ownership migration | EC → Guardian Safe (first transfer) |
| 9 | Validation | Verify `EC.owner() == Guardian Safe` |
| 10 | Final validation | Optional pause drill |

---

## Security Recommendations

| Topic | Recommendation |
|-------|----------------|
| Deployer separation | Guardian signers ≠ deployer hot wallet |
| Governance overlap | Max 1 signer overlap between Guardian and Governance Safes |
| Geography | Signers 1–3 and 4–5 in different regions |
| Communication | Encrypted channel for incident coordination |
| Testing | Quarterly signing drill on Sepolia |

---

## Related Documents

- `docs/governance/GUARDIAN_MULTISIG_SPEC.md`
- `docs/governance/OWNERSHIP_TARGETS.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`
- `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md`
- `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`
