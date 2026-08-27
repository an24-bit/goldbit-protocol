# Token Transfer Execution Plan — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION — Execution plan (no live transfers)  
**Governance phase:** Phase 1 — Founder Control Model  
**Prerequisite:** Custody wallet addresses populated in `token-custody.json`  
**Registry:** `deployments/sepolia-v2/token-custody.json`  
**Validation script:** `scripts/validation/validate-token-custody.js`  
**Date:** 2026-06-05

---

## Purpose

This document defines the procedure for transferring the entire 10,000,000 GBIT supply from the founder/deployer EOA to three founder-controlled custody wallets. **No live transfers are executed in this documentation step.**

---

## Scope Boundaries

| In scope | Out of scope |
|----------|--------------|
| Transfer sequence design | Live `GoldbitToken.transfer()` execution |
| Pre/post validation checklist | Multisig deployment |
| Validation script | Ownership migration (STEP 47) |
| Rollback reference | Contract modifications |
| Registry update procedure | Governance committee formation |

---

## Current and Target State

### Current (pre-execution)

| Holder | GBIT |
|--------|------|
| Founder/Deployer `0x411e9a6fD5347C3705C91B81ef3548406D055218` | 10,000,000 |
| Private Allocation Wallet | 0 (address TBD) |
| Ecosystem Reserve Wallet | 0 (address TBD) |
| Growth Reserve Wallet | 0 (address TBD) |

### Target (post-execution)

| Holder | GBIT |
|--------|------|
| Founder/bootstrap EOA | **0** |
| Private Allocation Wallet | 500,000 |
| Ecosystem Reserve Wallet | 6,000,000 |
| Growth Reserve Wallet | 3,500,000 |
| **Total** | **10,000,000** |

**Invariant:** `500,000 + 6,000,000 + 3,500,000 = 10,000,000`

---

## Operator Prerequisites

Before executing live transfers:

| # | Prerequisite | Verification |
|---|--------------|--------------|
| P1 | Architecture revised for Phase 1 (46B.REVISION) | `TOKEN_ALLOCATION_ARCHITECTURE.md` |
| P2 | Custody design complete | `CUSTODY_WALLET_DESIGN.md` |
| P3 | Three custody wallet addresses provisioned | Distinct addresses in `token-custody.json` |
| P4 | `token-custody.json` addresses populated | `deployed: true` per wallet |
| P5 | Hardware wallet / key backup in place | Operator security checklist |
| P6 | Founder/deployer holds `PRIVATE_KEY` | Sufficient Sepolia ETH for gas |
| P7 | Operator written approval | Sign-off record |
| P8 | Rollback plan reviewed | `TOKEN_TRANSFER_ROLLBACK_PLAN.md` |

**Not required:** Multisig deployment, 3-of-5 signer committee, protocol Safe custody configuration.

---

## Phase 1 — Pre-Transfer Validation

Run **before** any `transfer()` transaction.

### 1.1 Supply integrity

```bash
CUSTODY_PHASE=pre npm run validate:token-custody
```

| Check | Expected | Fail action |
|-------|----------|-------------|
| `totalSupply()` | `10_000_000e18` | **HALT** |
| `MAX_SUPPLY()` | `10_000_000e18` | **HALT** |
| `totalSupply == MAX_SUPPLY` | true | **HALT** |

### 1.2 Founder/deployer balance

| Check | Expected | Fail action |
|-------|----------|-------------|
| Founder GBIT balance | `10_000_000e18` | **HALT** |
| Founder ETH balance | ≥ 0.001 ETH | Fund before proceeding |

### 1.3 Custody wallet addresses populated

Read `deployments/sepolia-v2/token-custody.json`:

| Field | Required |
|-------|----------|
| `privateAllocationWallet.address` | Non-empty `0x` address |
| `ecosystemReserveWallet.address` | Non-empty `0x` address |
| `growthReserveWallet.address` | Non-empty `0x` address |
| All three addresses distinct | No duplicates |
| None equal to protocol Safes | Separation enforced |
| None equal to treasury fee wallets | Exclusion enforced |
| `governancePhase` | `phase1-founder-control` |

### 1.4 Custody wallet control verified (Phase 1)

For Phase 1 founder-controlled wallets:

| Wallet | Expected control |
|--------|-----------------|
| Private Allocation | Founder-controlled dedicated wallet |
| Ecosystem Reserve | Founder-controlled dedicated wallet |
| Growth Reserve | Founder-controlled dedicated wallet |

**Verification:**

- Confirm `controller: "Founder"` in registry for each wallet
- Confirm addresses are distinct from protocol Safes and treasury wallets
- If Gnosis Safe: confirm founder is authorized owner (1-of-1 acceptable)
- If hardware wallet EOA: confirm address matches provisioned custody address

**Not required in Phase 1:** 3-of-5 threshold, Guardian/Governance signer set matching.

### 1.5 Excluded wallet check

Confirm custody addresses are **not**:

- `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` (Guardian protocol Safe)
- `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` (Governance protocol Safe)
- Any `treasuryWallets.*` address from `addresses.json`

### Phase 1 gate

**Proceed to Phase 2 only if all Phase 1 checks pass.**

---

## Phase 2 — Allocation Transfers

Execute as **founder/deployer EOA** in a single operational session. Use sequential nonces.

**Token:** `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568`  
**Function:** `transfer(address to, uint256 amount)`

### Transfer amounts (wei)

| Label | Human | Wei |
|-------|-------|-----|
| Private | 500,000 GBIT | `500000000000000000000000` |
| Ecosystem | 6,000,000 GBIT | `6000000000000000000000000` |
| Growth | 3,500,000 GBIT | `3500000000000000000000000` |

### Transfer #1 — Private Allocation

| Field | Value |
|-------|-------|
| Amount | **500,000 GBIT** |
| From | Founder/Deployer `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| To | Private Allocation Wallet |

```bash
cast send $GBIT_TOKEN \
  "transfer(address,uint256)" $PRIVATE_ALLOCATION_WALLET 500000000000000000000000 \
  --rpc-url $SEPOLIA_RPC_URL \
  --private-key $FOUNDER_PRIVATE_KEY
```

### Transfer #2 — Ecosystem Reserve

| Field | Value |
|-------|-------|
| Amount | **6,000,000 GBIT** |
| From | Founder/Deployer |
| To | Ecosystem Reserve Wallet |

### Transfer #3 — Growth Reserve

| Field | Value |
|-------|-------|
| Amount | **3,500,000 GBIT** |
| From | Founder/Deployer |
| To | Growth Reserve Wallet |

### Transfer ordering rules

| Rule | Rationale |
|------|-----------|
| Execute T1 → T2 → T3 sequentially | Nonce ordering; verify each step |
| Do not batch via multicall | Simpler rollback per step |
| Do not skip intermediate balance checks | Catch partial failure early |
| Do not transfer to protocol Safes | Architecture violation |

### Registry update (during execution)

After each transfer, append to `token-custody.json` → `transfers.transactions`. Set `transfers.status` to `in_progress` after T1; `completed` after Phase 3 pass.

---

## Phase 3 — Post-Transfer Validation

```bash
CUSTODY_PHASE=post npm run validate:token-custody
```

### Required balances

| Wallet | Expected GBIT |
|--------|---------------|
| Private Allocation Wallet | 500,000 |
| Ecosystem Reserve Wallet | 6,000,000 |
| Growth Reserve Wallet | 3,500,000 |
| Founder/bootstrap EOA | **0** |
| **Sum** | **10,000,000** |

### Phase 3 gate

| Outcome | Action |
|---------|--------|
| All PASS | Mark `token-custody.json` `status: "allocated"` |
| Any FAIL | **HALT** — invoke `TOKEN_TRANSFER_ROLLBACK_PLAN.md` |

---

## Validation Script Usage

```bash
CUSTODY_PHASE=pre npm run validate:token-custody
CUSTODY_PHASE=post npm run validate:token-custody
npm run validate:token-custody
```

Expected post-transfer output:

```
PASS  Private Allocation: 500000.0
PASS  Ecosystem Reserve: 6000000.0
PASS  Growth Reserve: 3500000.0
PASS  Deployer: 0.0
PASS  Total: 10000000.0
VALIDATION: PASSED (post)
```

---

## Security Controls (Phase 1)

| Control | Enforcement |
|---------|-------------|
| No new minting | `GoldbitToken` has no mint function |
| No privileged shortcut | Standard ERC20 `transfer` only |
| Exact amount transfers | Hard-coded wei values |
| Destination verification | Phase 1 address audit before send |
| Hardware wallet custody | Recommended for custody addresses |
| Separate wallets per bucket | Three distinct addresses |
| Rollback plan | Documented failure responses |

---

## Execution Checklist (operator copy)

```
[ ] Phase 1.1  totalSupply == MAX_SUPPLY == 10M
[ ] Phase 1.2  founder balance == 10M GBIT
[ ] Phase 1.3  custody addresses populated and distinct
[ ] Phase 1.4  founder control verified per registry
[ ] Phase 1.5  excluded wallets check passed
[ ] Phase 1.6  hardware wallet / backup confirmed
[ ] Phase 2.1  Transfer #1 — 500K → Private Allocation Wallet
[ ] Phase 2.2  Transfer #2 — 6M → Ecosystem Reserve Wallet
[ ] Phase 2.3  Transfer #3 — 3.5M → Growth Reserve Wallet
[ ] Phase 3    CUSTODY_PHASE=post npm run validate:token-custody
[ ] Registry   token-custody.json updated
```

---

## Related Documents

- `docs/governance/TOKEN_TRANSFER_ROLLBACK_PLAN.md`
- `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md`
- `docs/governance/CUSTODY_WALLET_DESIGN.md`
- `deployments/sepolia-v2/token-custody.json`
- `scripts/validation/validate-token-custody.js`

---

**Plan revised for Phase 1.** Live execution requires custody wallet provisioning and operator sign-off.
