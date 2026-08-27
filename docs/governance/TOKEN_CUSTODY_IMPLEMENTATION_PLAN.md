# Token Custody Implementation Plan — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION — Planning only (no execution)  
**Governance phase:** Phase 1 — Founder Control Model  
**Prerequisite:** Custody wallet addresses provisioned  
**Execution step:** STEP 46B.4 (Allocation Transfers)  
**Date:** 2026-06-05

---

## Scope

This plan defines the sequence for moving 10,000,000 GBIT from the founder/deployer EOA to three dedicated founder-controlled custody wallets. **No transfers are executed in this documentation step.**

---

## Current State

Verified on Sepolia (2026-06-05):

| Field | Value |
|-------|-------|
| Network | Sepolia (`chainId` 11155111) |
| `GoldbitToken` | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` |
| `MAX_SUPPLY` | 10,000,000 GBIT |
| `totalSupply()` | 10,000,000 GBIT |
| Founder/Deployer | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Founder GBIT balance | **10,000,000 GBIT (100%)** |
| Custody wallets | Not provisioned |
| Allocation transfers | Not executed |
| Protocol ownership migration | Pending |
| Governance committee | **None** — founder-led Phase 1 |

---

## Target State

After allocation transfer execution:

| Wallet | Target balance | Phase 1 Controller |
|--------|----------------|-------------------|
| Private Allocation Wallet | 500,000 GBIT | Founder |
| Ecosystem Reserve Wallet | 6,000,000 GBIT | Founder |
| Growth Reserve Wallet | 3,500,000 GBIT | Founder |
| Deployer/bootstrap EOA | **0 GBIT** | — |

### Balance equation

```
500,000 + 6,000,000 + 3,500,000 = 10,000,000 GBIT
```

Bootstrap EOA residual after transfers: **0 GBIT**.

---

## Prerequisites (before allocation transfer)

| # | Prerequisite | Status |
|---|--------------|--------|
| P1 | Architecture revised for Phase 1 founder control | ✅ |
| P2 | Three custody wallet addresses provisioned | ☐ |
| P3 | `deployments/sepolia-v2/token-custody.json` populated | ☐ |
| P4 | Founder retains `GoldbitToken.transfer` capability | ✅ |
| P5 | Hardware wallet / key backup procedures in place | ☐ Operator |
| P6 | Operator approval for allocation transfers | ☐ |

### Explicit non-prerequisites

- Multisig deployment — **not required** for Phase 1
- 3-of-5 signer committee — **does not exist**
- Ownership migration (STEP 47) — not required before allocation transfers
- New smart contracts — explicitly excluded
- `RewardsManagerV2` pre-funding — separate operational decision

---

## Implementation Sequence

### Phase 1 — Pre-flight validation

```bash
CUSTODY_PHASE=pre npm run validate:token-custody
```

**Pass criteria:**

- `totalSupply == MAX_SUPPLY == 10_000_000e18`
- Founder/deployer balance == `10_000_000e18`
- Three custody wallet addresses populated and distinct
- No overlap with protocol Safes or treasury fee wallets
- `governancePhase == phase1-founder-control` in registry

### Phase 2 — Allocation transfers (founder/deployer EOA)

Execute as founder/deployer in a single operational session (nonce-ordered):

| Order | Action | Amount (GBIT) | Recipient |
|-------|--------|---------------|-----------|
| T1 | `GoldbitToken.transfer` | 500,000 | Private Allocation Wallet |
| T2 | `GoldbitToken.transfer` | 6,000,000 | Ecosystem Reserve Wallet |
| T3 | `GoldbitToken.transfer` | 3,500,000 | Growth Reserve Wallet |

```solidity
uint256 constant PRIVATE_ALLOC   = 500_000  * 10**18;
uint256 constant ECOSYSTEM_RESERVE = 6_000_000 * 10**18;
uint256 constant GROWTH_RESERVE   = 3_500_000 * 10**18;
```

### Phase 3 — Post-transfer validation

```bash
CUSTODY_PHASE=post npm run validate:token-custody
```

| # | Check | Expected |
|---|-------|----------|
| V1 | `balanceOf(deployer)` | `0` |
| V2 | `balanceOf(privateAllocationWallet)` | `500_000e18` |
| V3 | `balanceOf(ecosystemReserveWallet)` | `6_000_000e18` |
| V4 | `balanceOf(growthReserveWallet)` | `3_500_000e18` |
| V5 | Sum of four balances | `10_000_000e18` |
| V6 | `totalSupply()` unchanged | `10_000_000e18` |

### Phase 4 — Registry update

Update `deployments/sepolia-v2/token-custody.json` with addresses, tx hashes, and `status: "allocated"`.

---

## Validation Rules

### Hard constraints (must pass)

| Rule | Validation |
|------|------------|
| Sum equals 10M | All wallet balances + deployer == totalSupply |
| No additional minting | `totalSupply` unchanged |
| No allocation imbalance | Each wallet matches exact target |
| Deployer zero residual | `balanceOf(deployer) == 0` |
| Distinct custody addresses | Three unique addresses |
| No protocol Safe custody | Excluded wallet check |

### Soft constraints (operator policy)

| Rule | Notes |
|------|-------|
| Transfers in single session | Minimise bootstrap key exposure |
| Record all tx hashes | Audit trail |
| Hardware wallet for custody addresses | Recommended |
| Do not fund `RewardsManagerV2` in same step | Incremental funding separate decision |

---

## Failure Handling

| Failure | Response |
|---------|----------|
| Partial transfer | **Stop.** Complete remaining transfers from deployer residual. |
| Wrong amount | **Stop.** Corrective transfer from affected wallet (founder-controlled). |
| Wrong recipient | **Stop.** Corrective transfer if recoverable. |
| Founder key compromised | Incident response; key rotation |

**No mint recovery path exists.** All corrections must be transfers from existing holders.

---

## What This Plan Does Not Include

| Excluded | Reason |
|----------|--------|
| Contract changes | Architecture decision |
| Multisig deployment | Phase 1 not required |
| Ownership migration | STEP 47+ |
| Governance committee formation | Phase 2 |
| Mainnet execution | Sepolia testnet first |

---

## Timeline

| Step | Activity | Execution |
|------|----------|-----------|
| **46B.1** | Architecture lock | ✅ |
| **46B.2** | Custody wallet design | ✅ |
| **46B.3** | Transfer execution plan | ✅ |
| **46B.REVISION** | Founder control model refinement | ✅ |
| **46B.4** | Wallet provisioning + allocation transfers | Next |
| **47+** | Ownership migration (optional, Phase 2) | Future |

---

## Related Documents

- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`
- `docs/governance/TOKEN_CUSTODY_PLAN.md`
- `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`
- `deployments/sepolia-v2/token-custody.json`
