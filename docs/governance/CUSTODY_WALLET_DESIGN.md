# Custody Wallet Design — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION — Design refined for Phase 1 founder control  
**Model:** Option A+ — Wallet Segregation + Phase 1 Founder Control  
**Date:** 2026-06-05  
**Registry:** `deployments/sepolia-v2/token-custody.json`

---

## Purpose

This document defines the custody wallet structure for Sepolia testnet and future production deployment. Three dedicated wallets hold the locked GBIT allocation buckets. During **Phase 1**, all custody wallets are **founder-controlled**.

**No token transfers occur in this documentation step.** Wallet addresses are populated before allocation transfer execution.

---

## Operational Context

Goldbit is a founder-led project with no operational governance committee, board, or independent signers. Custody wallet design reflects this reality. Multisig structures are **not required** for Phase 1 token custody.

---

## Architecture Overview

```
                    GoldbitToken (10M cap)
                            │
                   Founder / Deployer (bootstrap)
                            │
         ┌──────────────────┼──────────────────┐
         ▼                  ▼                  ▼
  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
  │ Private     │   │ Ecosystem   │   │ Growth      │
  │ Allocation  │   │ Reserve     │   │ Reserve     │
  │ 500K GBIT   │   │ 6M GBIT     │   │ 3.5M GBIT   │
  └──────┬──────┘   └──────┬──────┘   └──────┬──────┘
         │                 │                  │
         └─────────────────┴──────────────────┘
                           │
                    Founder control (Phase 1)
              hardware wallet / dedicated EOA
```

### Design principles

| Principle | Implementation |
|-----------|----------------|
| Bucket segregation | One wallet per allocation bucket |
| Phase 1 founder control | Founder retains operational authority |
| No protocol Safe custody | GBIT buckets not sent to protocol Safes |
| No deployer residual | Bootstrap EOA → 0 GBIT after allocation transfers |
| No hidden admin | `GoldbitToken` has no Ownable |
| Future migration path | Phase 2 governance options documented, not committed |

---

## Wallet Inventory

| Wallet | Allocation (GBIT) | Address | Phase 1 Controller | Wallet type |
|--------|-------------------|---------|-------------------|-------------|
| Private Allocation | 500,000 | TBD | Founder | Dedicated custody wallet |
| Ecosystem Reserve | 6,000,000 | TBD | Founder | Dedicated custody wallet |
| Growth Reserve | 3,500,000 | TBD | Founder | Dedicated custody wallet |

**Validation:** `500,000 + 6,000,000 + 3,500,000 = 10,000,000` ✅

---

## Phase 1 Wallet Implementation

### Recommended configuration

| Parameter | Value |
|-----------|-------|
| Controller | Founder `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Implementation | Hardware wallet or dedicated EOA per bucket |
| Threshold | Founder sole control |
| Key management | Hardware wallet + offline backup |
| Separation | Three distinct addresses — no commingling |

### Acceptable wallet types (Phase 1)

| Type | Notes |
|------|-------|
| Hardware wallet (EOA) | **Recommended** — Ledger/Trezor or equivalent |
| Dedicated software EOA | Acceptable for testnet; not recommended for mainnet |
| Founder-controlled Gnosis Safe (1-of-1) | Acceptable if hardware signer is sole owner |

### Not required (Phase 1)

| Type | Notes |
|------|-------|
| 3-of-5 multisig custody Safe | Deferred to Phase 2 if governance expansion activated |
| Guardian signer set | No operational committee exists |
| Governance signer set | No operational committee exists |

---

## Private Allocation Wallet

### Purpose

- Strategic allocations to approved partners
- Early participants per locked cap table
- Approved ecosystem contributors
- Private round distributions (off-chain vesting schedules)

### Allocation

**500,000 GBIT** (5% of total supply)

### Phase 1 control

| Field | Value |
|-------|-------|
| Controller | Founder |
| Outbound policy | Founder approval + documented allocation register |
| Emergency response | Founder key recovery procedures |

---

## Ecosystem Reserve Wallet

### Purpose

- Loyalty rewards funding (`RewardsManagerV2` incremental top-ups)
- Ecosystem incentives and grants
- Community growth programs
- Builder fund and integration incentives

### Allocation

**6,000,000 GBIT** (60% of total supply)

### Phase 1 control

| Field | Value |
|-------|-------|
| Controller | Founder |
| Outbound policy | Founder approval + documented register |
| Funding pattern | Incremental — full 6M not deposited to `RewardsManagerV2` at once |

### Funding pattern (post-allocation)

```
Ecosystem Reserve Wallet
        │
        ├──► RewardsManagerV2 (incremental loyalty pool funding)
        ├──► Community grant recipients
        └──► Ecosystem program wallets
```

---

## Growth Reserve Wallet

### Purpose

- Strategic partnerships and joint ventures
- Geographic and product expansion initiatives
- Future liquidity programs (CEX/DEX)
- Business development and institutional onboarding

### Allocation

**3,500,000 GBIT** (35% of total supply)

### Phase 1 control

| Field | Value |
|-------|-------|
| Controller | Founder |
| Outbound policy | Founder approval + written justification |
| Timelock | None during Phase 1 |

### Phase 2 option

If governance expansion is activated, Growth Reserve may adopt multisig approval, on-chain timelock (`GovernanceV2`), or board oversight. No specific model is committed.

---

## Non-Custody Wallets (excluded)

These addresses must **not** receive GBIT allocation bucket transfers.

| Wallet | Address | Role | Why excluded |
|--------|---------|------|--------------|
| Deployer/bootstrap EOA | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Bootstrap | Must be zero post-allocation |
| Guardian protocol Safe | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` | Future `EmergencyController` owner | Not Phase 1 custody |
| Governance protocol Safe | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` | Future `GovernanceV2` owner | Not Phase 1 custody |
| Treasury fee wallets | See `token-custody.json` | Fee routing | Revenue, not GBIT buckets |

---

## Wallet Provisioning Specification (pre-allocation transfer)

| Parameter | Private Allocation | Ecosystem Reserve | Growth Reserve |
|-----------|-------------------|-------------------|----------------|
| Controller | Founder | Founder | Founder |
| Wallet type | Dedicated custody | Dedicated custody | Dedicated custody |
| Recommended | Hardware wallet | Hardware wallet | Hardware wallet |
| Addresses | Unique per bucket | Unique per bucket | Unique per bucket |
| Initial GBIT | 0 until founder transfer | 0 until founder transfer | 0 until founder transfer |

Post-provisioning: update `token-custody.json` addresses and set `deployed: true`.

---

## Phase 2 Migration Path (future)

When governance expansion is activated:

| Trigger | Action |
|---------|--------|
| Staff hired | Evaluate multisig requirement |
| Independent signers available | Consider 2-of-3 or 3-of-5 custody migration |
| Board established | Consider board-controlled custody |
| Scale justifies timelock | Consider `GovernanceV2` timelock for Growth Reserve |

Possible models (no commitment): 2-of-3 multisig, 3-of-5 multisig, timelock governance, board-controlled custody, community governance.

Deployed protocol Safes may be used for **protocol ownership migration** (STEP 47+) independently of custody wallet migration decisions.

---

## Validation Checklist

| # | Requirement | Status |
|---|-------------|--------|
| V1 | `500K + 6M + 3.5M = 10M` | ✅ |
| V2 | No overlap between custody wallets | ✅ Three distinct addresses |
| V3 | No wallet outside defined scope | ✅ Excluded list documented |
| V4 | Phase 1 founder control documented | ✅ |
| V5 | No hidden admin on GBIT | ✅ `GoldbitToken` has no Ownable |
| V6 | Protocol Safes ≠ custody wallets | ✅ Documented exclusion |
| V7 | Treasury fee wallets ≠ custody | ✅ Documented exclusion |
| V8 | Phase 2 path documented | ✅ No model committed |

---

## Related Documents

- `deployments/sepolia-v2/token-custody.json`
- `docs/governance/MULTISIG_STRUCTURE.md`
- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`
- `docs/governance/TOKEN_CUSTODY_PLAN.md`
- `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md`

---

**Revised for Phase 1.** Custody wallet addresses populated before allocation transfer execution.
