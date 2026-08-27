# Allocation Release Register — Goldbit V2

**Version:** 1.0  
**Status:** STEP 46B.3A — Documentation only  
**Governance phase:** Phase 1 — Founder Control Model  
**Enforcement:** None on-chain — operational accountability record only

---

## Purpose

This register provides a simple governance record for GBIT distributions from allocation custody wallets. It supports investor transparency and internal audit without requiring smart contract enforcement.

**Applies to outbound transfers from:**

| Wallet | Allocation | Phase 1 controller |
|--------|------------|-------------------|
| Private Allocation | 500,000 GBIT | Founder |
| Ecosystem Reserve | 6,000,000 GBIT | Founder |
| Growth Reserve | 3,500,000 GBIT | Founder |

---

## Register Format

| Column | Description |
|--------|-------------|
| **Date** | UTC date of transfer execution (YYYY-MM-DD) |
| **Wallet** | Source bucket: `Private Allocation` \| `Ecosystem Reserve` \| `Growth Reserve` |
| **Amount** | GBIT transferred (human-readable, e.g. `50,000`) |
| **Purpose** | Brief purpose (e.g. loyalty pool top-up, strategic grant, partnership) |
| **Recipient** | Recipient address or entity name |
| **Authorised By** | Founder (Phase 1) — name or role |
| **Notes** | Tx hash, block number, approval reference, vesting terms if applicable |

### Example entries

| Date | Wallet | Amount | Purpose | Recipient | Authorised By | Notes |
|------|--------|--------|---------|-----------|---------------|-------|
| 2026-06-10 | Ecosystem Reserve | 10,000 | RewardsManagerV2 loyalty pool top-up | `0x0a95...9dD9` | Founder | `tx: 0xabc...` |
| 2026-07-01 | Private Allocation | 25,000 | Early supporter allocation | `0x1234...` | Founder | Off-chain vesting 12mo |
| 2026-08-15 | Growth Reserve | 100,000 | Strategic partnership | `0x5678...` | Founder | Board memo ref: GP-001 |

---

## Operating Rules (Phase 1)

| Rule | Requirement |
|------|-------------|
| Record before or immediately after transfer | Every outbound GBIT from allocation wallets |
| Do not exceed bucket totals | Private ≤ 500K; Ecosystem ≤ 6M; Growth ≤ 3.5M (cumulative) |
| Incremental Ecosystem funding | Full 6M not deposited to `RewardsManagerV2` at once |
| Treasury fee wallets excluded | Fee routing wallets do not receive allocation bucket GBIT |
| Protocol Safes excluded | `0x5C1D...7e2` and `0x1209...5322` are not allocation custody |

---

## Balance Reconciliation

Periodically reconcile register cumulative totals against on-chain balances:

```bash
CUSTODY_PHASE=post npm run validate:token-custody
```

**Invariant:** `wallet on-chain balance + sum(releases from register) = original bucket allocation` (adjusted for any in-flight transfers).

---

## Phase 2 Note

When governance expansion is activated, the **Authorised By** column may change to reflect multisig approval, board resolution, or governance proposal ID. This document remains the operational register; enforcement mechanism may evolve separately.

---

## Related Documents

- `docs/governance/TOKEN_CUSTODY_PLAN.md`
- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`
- `deployments/sepolia-v2/token-custody.json`
- `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`

---

**Documentation only.** No smart contract enforcement.
