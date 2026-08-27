# Token Custody Plan — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION  
**Model:** Option A+ — Wallet Segregation + Phase 1 Founder Control  
**Governance phase:** Phase 1 — Founder Control Model  
**Date:** 2026-06-05

---

## Overview

Goldbit allocates its fixed 10,000,000 GBIT supply across three dedicated custody wallets. Each wallet has a defined purpose, documented allocation target, and Phase 1 founder control. No vault contracts enforce these buckets on-chain — custody discipline and wallet segregation provide enforcement.

**Token contract:** `GoldbitToken` — `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` (Sepolia)

**Operational context:** Goldbit is a founder-led project. There is no operational governance committee, board, or independent multisig signers during Phase 1.

---

## Allocation Summary

| Wallet | GBIT | % | Phase 1 Controller |
|--------|------|---|-------------------|
| Private Allocation Wallet | 500,000 | 5% | Founder |
| Ecosystem Reserve Wallet | 6,000,000 | 60% | Founder |
| Growth Reserve Wallet | 3,500,000 | 35% | Founder |
| **Total** | **10,000,000** | **100%** | — |

Wallet addresses: **TBD** — provisioned before allocation transfer execution.

---

## Phase 1 Security Model

| Protection | Requirement |
|------------|-------------|
| Hardware wallet custody | Recommended for all reserve wallets |
| Offline key backup | Required |
| Separate reserve wallets | Required — one address per bucket |
| Operational security procedures | Documented |
| Recovery procedures | Documented |

---

## Private Allocation Wallet

### Purpose

- Strategic allocations to aligned partners and early supporters
- Private participant distributions per approved cap table
- Early ecosystem contributor grants
- Pre-launch strategic commitments documented off-chain

### Allocation

**500,000 GBIT** (5% of total supply)

### Control (Phase 1)

| Field | Value |
|-------|-------|
| Controlling authority | **Founder** |
| Founder address | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Wallet type | Dedicated custody wallet (hardware wallet or dedicated EOA) |
| Custody wallet address | TBD |

### Restrictions

| Rule | Enforcement |
|------|-------------|
| No unauthorised transfers | Founder-approved releases only; documented in allocation register |
| No additional minting | `GoldbitToken` has no mint function |
| Transfers documented | Off-chain register: recipient, amount, purpose, tx hash |
| Vesting schedules | Off-chain / contractual until future on-chain vesting phase |
| Separate from other buckets | Distinct wallet address required |

### Out of scope

- Ecosystem or Growth Reserve funds
- Fee revenue routing (`TreasuryManagerV2` wallets)
- Loyalty reward pool operations (`RewardsManagerV2` direct custody of full 6M)

---

## Ecosystem Reserve Wallet

### Purpose

- Ecosystem growth programs and grants
- **Loyalty rewards funding** — incremental `GoldbitToken.transfer(RewardsManagerV2, amount)`
- Community incentives and ambassador programs
- Future platform initiatives (testnet incentives, integrations, builder fund)
- Ecosystem partnerships requiring token support

### Allocation

**6,000,000 GBIT** (60% of total supply)

### Control (Phase 1)

| Field | Value |
|-------|-------|
| Controlling authority | **Founder** |
| Founder address | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Wallet type | Dedicated custody wallet (hardware wallet or dedicated EOA) |
| Custody wallet address | TBD |

### Restrictions

| Rule | Enforcement |
|------|-------------|
| Subject to documented approval process | Founder decision + allocation register |
| Incremental rewards funding | Full 6M is **not** deposited to `RewardsManagerV2` at once |
| 5% annual accrual policy | Operational — rewards released per loyalty policy |
| Accounting | `token-custody.json` tracks reserve balance vs. deployed amounts |
| Large releases | Documented justification required |

### Typical funding flows

```
Ecosystem Reserve Wallet
        │
        ├──► RewardsManagerV2 (loyalty pool top-up)
        ├──► Community grant recipients
        └──► Ecosystem partnership wallets
```

Each flow requires founder approval and documentation during Phase 1.

---

## Growth Reserve Wallet

### Purpose

- Future geographic and product expansion
- Strategic partnerships and joint ventures
- Liquidity provision initiatives (CEX/DEX market making)
- Business development and institutional onboarding
- Long-horizon strategic investments

### Allocation

**3,500,000 GBIT** (35% of total supply)

### Control (Phase 1)

| Field | Value |
|-------|-------|
| Controlling authority | **Founder** |
| Founder address | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Wallet type | Dedicated custody wallet (hardware wallet or dedicated EOA) |
| Custody wallet address | TBD |
| Timelock | None during Phase 1; may be adopted in Phase 2 |

### Restrictions

| Rule | Enforcement |
|------|-------------|
| Subject to documented approval | Founder decision + written justification |
| No commingling with Ecosystem Reserve | Separate wallet address |
| Public accountability | Document releases in allocation register |
| Phase 2 option | May adopt multisig or timelock when governance expansion is activated |

---

## Distinction from Treasury Fee Wallets

Goldbit operates **two separate wallet systems**. They must not be conflated.

| System | Asset | Purpose | Configured in |
|--------|-------|---------|---------------|
| **Token custody wallets** | GBIT allocations | 500K / 6M / 3.5M supply buckets | This document |
| **Treasury fee wallets** | ETH / ERC20 fees | Revenue routing (40/25/15/10/10 BPS) | `TreasuryManagerV2`, `addresses.json` → `treasuryWallets` |

The treasury `growth` wallet receives **platform fee revenue**, not the 3.5M GBIT Growth Reserve.

---

## Distinction from Protocol Safes

| Address | Role | Phase 1 status |
|---------|------|----------------|
| `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` | Future `EmergencyController` owner target | Deployed infrastructure — **not** custody controller |
| `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` | Future `GovernanceV2` owner target | Deployed infrastructure — **not** custody controller |

Protocol Safes must **not** receive GBIT allocation bucket transfers during Phase 1.

---

## Custody Wallet Registry

`deployments/sepolia-v2/token-custody.json`:

```json
{
  "governancePhase": "phase1-founder-control",
  "operationalModel": "founder-led",
  "wallets": {
    "privateAllocation": { "controller": "Founder", "allocation": "500000" },
    "ecosystemReserve": { "controller": "Founder", "allocation": "6000000" },
    "growthReserve": { "controller": "Founder", "allocation": "3500000" }
  }
}
```

---

## Pre-Allocation State (current)

| Holder | GBIT | Status |
|--------|------|--------|
| Founder/Deployer `0x411e9a6fD5347C3705C91B81ef3548406D055218` | 10,000,000 | Pending allocation transfers |
| Private Allocation Wallet | 0 | Not yet provisioned |
| Ecosystem Reserve Wallet | 0 | Not yet provisioned |
| Growth Reserve Wallet | 0 | Not yet provisioned |

---

## Future Governance Migration (Phase 2)

Phase 2 may be activated when staff, governance participants, or independent signers exist. Possible future models include 2-of-3 multisig, 3-of-5 multisig, timelock governance, board-controlled custody, or community governance. **No commitment** is made to any specific model.

---

## Sign-Off

| Field | Status |
|-------|--------|
| Architecture revised for founder-led Phase 1 | ✅ |
| Three-wallet model defined | ✅ |
| Founder control documented | ✅ |
| Phase 2 migration path documented | ✅ |
| Wallet addresses provisioned | ☐ Before allocation transfer |
| Allocation transfers executed | ☐ STEP 46B.4 |
| On-chain validation complete | ☐ STEP 46B.4 |

---

## Related Documents

- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`
- `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md`
- `docs/governance/CUSTODY_WALLET_DESIGN.md`
- `docs/governance/ALLOCATION_RELEASE_REGISTER.md`
- `deployments/sepolia-v2/token-custody.json`
