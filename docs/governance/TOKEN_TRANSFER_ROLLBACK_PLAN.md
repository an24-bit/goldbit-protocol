# Token Transfer Rollback Plan — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION  
**Governance phase:** Phase 1 — Founder Control Model  
**Scope:** Allocation transfer failure response (founder → custody wallets)  
**Date:** 2026-06-05

---

## Purpose

This document defines operator response procedures when GBIT allocation transfers fail, produce incorrect balances, or target wrong addresses. **No GBIT can be re-minted** — all recovery is via corrective transfers from existing holders.

During Phase 1, the founder controls all custody wallets and can execute corrective transfers directly.

---

## Critical Constraint

```
GoldbitToken: single mint at deploy — no external mint() — supply recovery impossible
```

Any rollback strategy must use **transfers only**, never minting.

---

## Failure Scenarios

### F1 — Incorrect wallet address

**Symptoms:** Transfer succeeded but recipient is wrong address (typo, protocol Safe, treasury wallet).

| Severity | Critical |
|----------|----------|

**Response:**

1. **HALT** all further transfers immediately.
2. Record erroneous `txHash`, intended vs actual recipient.
3. If tokens sent to **known custody wallet** (wrong bucket): founder corrective transfer between wallets.
4. If tokens sent to **EOA or unknown address**: Incident response; assess recoverability.
5. If tokens sent to **protocol Safe**: Founder coordinated transfer to correct custody wallet.
6. Do **not** attempt redeploy or remint.
7. Re-run `CUSTODY_PHASE=post npm run validate:token-custody` after correction.

---

### F2 — Partial transfer (1 or 2 of 3 complete)

**Symptoms:** Founder balance neither 10M nor 0; one or two custody wallets funded.

| Severity | High |
|----------|----------|

**Response:**

1. **HALT** — do not guess remaining amounts.
2. Run `CUSTODY_PHASE=pre npm run validate:token-custody` to snapshot balances.
3. Calculate remaining transfers from targets in `token-custody.json`.
4. Complete **only missing transfers** with exact remaining amounts.
5. Never double-send to a wallet that already holds its target balance.
6. Re-run Phase 3 validation.

---

### F3 — Failed transaction (revert / out of gas)

**Symptoms:** `cast send` reverts; no balance change for intended recipient.

| Severity | Medium |
|----------|----------|

**Response:**

1. **HALT** before retrying blindly.
2. Capture revert reason and nonce state.
3. Verify founder still holds expected balance.
4. Fund founder ETH if out-of-gas.
5. Retry **same transfer** with identical amount and recipient.
6. Record tx hashes in `token-custody.json`.

---

### F4 — Balance mismatch (transfers complete but totals wrong)

**Symptoms:** All three txs confirmed; validation reports FAIL.

| Severity | Critical |
|----------|----------|

**Response:**

1. **HALT** — freeze further token movements.
2. Run `CUSTODY_PHASE=post npm run validate:token-custody`.
3. Query `Transfer` events on `GoldbitToken` since session start.
4. Compute delta per wallet vs target.
5. Founder executes corrective transfer from affected wallet.
6. Re-validate until all PASS.

---

### F5 — Custody wallet not provisioned

**Symptoms:** Phase 1 fails — empty address.

| Severity | Blocker |
|----------|---------|

**Response:**

1. **HALT** before Phase 2.
2. Provision custody wallet addresses (hardware wallet or dedicated EOA).
3. Populate `token-custody.json`.
4. Re-run Phase 1.

---

### F6 — Wallet misconfiguration

**Symptoms:** Address points to protocol Safe or treasury wallet.

| Severity | Blocker |
|----------|---------|

**Response:**

1. **HALT** — do not send GBIT to excluded address.
2. Provision correct founder-controlled custody address.
3. Update `token-custody.json`.
4. Re-run Phase 1.

---

## Response Procedure (general)

```
Failure detected
    → HALT transfers
    → validate-token-custody.js (snapshot)
    → Classify failure (F1–F6)
    → Investigate balances
    → Founder corrective transfer (if needed)
    → Re-validate totals
    → Update token-custody.json + incident log
```

---

## What NOT to do

| Action | Why forbidden |
|--------|---------------|
| Mint additional GBIT | No mint function |
| Redeploy GoldbitToken | Breaks protocol wiring |
| Transfer to protocol Safes as custody | Architecture violation |
| Deploy multisig to fix transfer error | Unrelated to rollback |
| Skip validation | Risk of silent imbalance |

---

## Recovery Authority Matrix (Phase 1)

| Scenario | Who can sign corrective transfer |
|----------|----------------------------------|
| Excess in Private Allocation Wallet | Founder (controls wallet) |
| Excess in Ecosystem/Growth Wallet | Founder (controls wallet) |
| Tokens stuck on founder/deployer (residual) | Founder EOA |
| Tokens sent to wrong EOA | Recipient cooperation required |
| Between custody wallets | Founder (controls all Phase 1 wallets) |

### Phase 2 note

If governance expansion is activated in the future, recovery authority may migrate to multisig or board-controlled signers per the model selected at Phase 2 activation.

---

## Incident Documentation

For any failure requiring corrective action, record:

| Field | Content |
|-------|---------|
| `incidentId` | Unique reference |
| `detectedAt` | Timestamp |
| `failureClass` | F1–F6 |
| `balancesSnapshot` | `validate-token-custody` output |
| `txHashes` | All attempted transfers |
| `correctiveTxHashes` | Recovery transfers |
| `finalValidation` | PASS / FAIL |

Store in `deployments/sepolia-v2/token-custody-incidents.json` (create if needed during live execution).

---

## Validation After Recovery

```bash
CUSTODY_PHASE=post npm run validate:token-custody
```

Recovery is complete **only when** `VALIDATION: PASSED` with all balance lines PASS.

---

## Related Documents

- `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`
- `docs/governance/CUSTODY_WALLET_DESIGN.md`
- `deployments/sepolia-v2/token-custody.json`
- `scripts/validation/validate-token-custody.js`

---

**Rollback plan revised for Phase 1 founder control.**
