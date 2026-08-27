# Token Allocation Architecture — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION — Architecture refined for founder-led Phase 1  
**Decision:** Option A+ — Wallet Segregation + Documented Allocation  
**Governance phase:** Phase 1 — Founder Control Model  
**Date:** 2026-06-05

---

## Purpose

This document defines how the fixed 10,000,000 GBIT supply is allocated, held, and governed. It reflects Goldbit's **current operational reality** as a founder-led project while preserving a documented path to future governance expansion.

---

## Operational Reality

Goldbit is currently a **founder-led project** with:

- No operational governance committee
- No board, foundation, or directors
- No independent multisig signers

The architecture must not assume active 3-of-5 Guardian or Governance multisig committees for token custody during Phase 1.

---

## Architecture Decision

| Choice | Decision |
|--------|----------|
| Supply enforcement | `GoldbitToken.MAX_SUPPLY` only (10M hard cap, single mint) |
| Allocation enforcement | **Dedicated custody wallets** + **documented tracking** + **founder operational control (Phase 1)** |
| Rejected at this stage | `AllocationVault.sol`, `ReserveVault.sol`, `VestingVault.sol`, or any new allocation contracts |
| Multisig deployment | **Not required** for Phase 1 custody |

Option A+ retains the existing V2 contract stack unchanged. Token economics are enforced through **operational custody discipline** and **wallet segregation** — not through new vault contracts or assumed multisig committees.

---

## Governance Phases

### Phase 1 — Founder Control Model (current)

| Field | Detail |
|-------|--------|
| Status | **Active** |
| Operator | Founder |
| Authority | Token custody, treasury administration, reserve management, governance administration, development decisions |
| Custody control | Founder-controlled dedicated wallets per allocation bucket |
| Multisig requirement | **None** for Phase 1 token custody |

### Phase 2 — Governance Expansion (future)

May be activated when:

- Staff are hired
- Governance participants exist
- Independent signers are available
- Operational scale justifies multisig governance

Future options may include (no commitment to any specific model):

- 2-of-3 multisig
- 3-of-5 multisig
- Timelock governance
- Board-controlled custody
- Community governance

Deployed protocol Safes on Sepolia (`0x5C1D...7e2`, `0x1209...5322`) are **future migration infrastructure** for protocol ownership — not an operational governance committee today.

---

## Allocation Breakdown

| Bucket | Amount (GBIT) | % of Supply | Custody Wallet | Phase 1 Controller |
|--------|---------------|-------------|----------------|-------------------|
| **Private Allocation** | 500,000 | 5% | Private Allocation Wallet | Founder |
| **Ecosystem Reserve** | 6,000,000 | 60% | Ecosystem Reserve Wallet | Founder |
| **Growth Reserve** | 3,500,000 | 35% | Growth Reserve Wallet | Founder |
| **Total** | **10,000,000** | **100%** | — | — |

**Invariant:** `500,000 + 6,000,000 + 3,500,000 = 10,000,000` — no remainder, no imbalance, no additional minting.

---

## Custody Model

### Layer 1 — Token contract (supply cap)

```
GoldbitToken (no Ownable)
├── MAX_SUPPLY = 10_000_000 * 10^18
├── Single constructor mint (deploy-time only)
└── No external mint path; burns permitted via ERC20Burnable
```

Supply inflation is impossible after deployment. Allocation compliance is a **custody** responsibility.

### Layer 2 — Dedicated custody wallets (allocation buckets)

Each allocation bucket maps to a **dedicated custody wallet** — separate addresses for bucket segregation. During Phase 1 these wallets are **founder-controlled** (hardware wallet or dedicated EOA recommended).

Custody wallets are **distinct from**:

- Protocol module contracts (`RewardsManagerV2`, `TreasuryManagerV2`, etc.)
- Treasury **fee-routing** wallets (`treasuryWallets.*` in `addresses.json`)
- Protocol Safes (future ownership migration targets, not Phase 1 custody)
- The deployer/bootstrap EOA after allocation transfers complete

```
Deployer / Founder (bootstrap)
        │
        │  One-time allocation transfers (STEP 46B.4+)
        ▼
┌───────────────────────────────────────────────────────────┐
│  Private Allocation Wallet     500,000 GBIT               │
│  Controller: Founder (Phase 1)                          │
├───────────────────────────────────────────────────────────┤
│  Ecosystem Reserve Wallet      6,000,000 GBIT             │
│  Controller: Founder (Phase 1)                            │
├───────────────────────────────────────────────────────────┤
│  Growth Reserve Wallet         3,500,000 GBIT             │
│  Controller: Founder (Phase 1)                            │
└───────────────────────────────────────────────────────────┘
```

### Layer 3 — Phase 1 security controls

| Control | Phase 1 implementation |
|---------|------------------------|
| Hardware wallet custody | Recommended for all reserve wallets |
| Offline key backup | Required |
| Separate reserve wallets | Required — one wallet per bucket |
| Operational security procedures | Documented operator runbook |
| Recovery procedures | Documented key-loss and incident response |

### Layer 4 — Phase 2 movement control (future, optional)

When governance expansion is activated, outbound GBIT transfers may require multisig approval, timelock delays, or board oversight. No specific model is committed in advance.

---

## Wallet Responsibilities

### Private Allocation Wallet (500,000 GBIT)

| Field | Value |
|-------|-------|
| **Purpose** | Strategic allocations, private participants, early ecosystem contributors |
| **Phase 1 controller** | Founder |
| **Outbound policy** | Founder-approved releases per documented cap table and allocation register |
| **Phase 2 path** | May migrate to multisig or board-controlled custody |

### Ecosystem Reserve Wallet (6,000,000 GBIT)

| Field | Value |
|-------|-------|
| **Purpose** | Ecosystem growth, loyalty rewards funding, community incentives, platform initiatives |
| **Phase 1 controller** | Founder |
| **Outbound policy** | Founder-approved incremental funding to `RewardsManagerV2` and ecosystem programs |
| **Typical destinations** | `RewardsManagerV2` (loyalty pool funding), community programs, ecosystem grants |

### Growth Reserve Wallet (3,500,000 GBIT)

| Field | Value |
|-------|-------|
| **Purpose** | Future expansion, strategic partnerships, liquidity initiatives, business development |
| **Phase 1 controller** | Founder |
| **Outbound policy** | Founder-approved strategic releases with documented justification |
| **Phase 2 path** | May adopt on-chain timelock or multisig if governance expansion is activated |

---

## Authority Model (Phase 1)

| Authority | Current role | Token custody role |
|-----------|--------------|-------------------|
| **Founder** | Operational authority | Controls all three allocation custody wallets |
| **Deployer EOA** | Bootstrap holder | Holds 100% GBIT until allocation transfers complete |
| **Protocol Safes** | Deployed, not operational committee | **Not** Phase 1 custody controllers |
| **GovernanceExecutorV2** | Module admin executor (when migrated) | Does **not** hold GBIT |

### Outbound transfer approval (Phase 1)

| Source wallet | Approval path |
|---------------|---------------|
| Private Allocation | Founder operational decision + documented register |
| Ecosystem Reserve | Founder operational decision + documented register |
| Growth Reserve | Founder operational decision + documented register |

### Relationship to protocol modules

| Module | Relationship to token allocations |
|--------|--------------------------------|
| `RewardsManagerV2` | Receives GBIT **funding** from Ecosystem Reserve Wallet; does not custody the 6M reserve |
| `TreasuryManagerV2` | Routes **fee revenue** (ETH/ERC20), not GBIT allocation buckets |
| `AllocationEngineV2` | Portfolio sleeve targets (BPS), not GBIT supply buckets |
| `GoldbitToken` | Supply cap only; no allocation logic |

---

## Ownership Assumptions

### Pre-allocation (current Sepolia state)

| Asset | Holder |
|-------|--------|
| 10,000,000 GBIT | Deployer/Founder EOA `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Protocol modules | Deployer EOA (ownership migration pending) |
| Protocol Safes | Deployed; future migration infrastructure only |

### Post-allocation target

| Asset | Holder |
|-------|--------|
| 500,000 GBIT | Private Allocation Wallet (founder-controlled) |
| 6,000,000 GBIT | Ecosystem Reserve Wallet (founder-controlled) |
| 3,500,000 GBIT | Growth Reserve Wallet (founder-controlled) |
| 0 GBIT | Deployer/bootstrap EOA (zero residual after allocation transfers) |

### Post-ownership-migration target (future)

| Contract | Owner (when Phase 2 activated) |
|----------|-------------------------------|
| `EmergencyController` | Protocol Safe or designated multisig |
| `GovernanceV2` | Protocol Safe or designated multisig |
| Operational modules | `GovernanceExecutorV2` |
| `GoldbitToken` | No owner — custody via wallet holders only |

**Critical assumption:** `GoldbitToken` is excluded from ownership migration. Allocation compliance depends on custody wallet discipline, not contract ownership.

---

## Security Assumptions

| ID | Assumption | Mitigation if violated |
|----|------------|------------------------|
| SA-01 | No additional GBIT minting is possible | `MAX_SUPPLY` enforced in `GoldbitToken` |
| SA-02 | Deployer transfers full 10M to three custody wallets with zero remainder | Validated on-chain post-transfer |
| SA-03 | Phase 1 custody uses separate founder-controlled wallets per bucket | Provisioned and verified in registry |
| SA-04 | Hardware wallet and offline backup procedures followed | Operator security runbook |
| SA-05 | Private Allocation movements require founder approval + documentation | Allocation register |
| SA-06 | Growth Reserve movements require documented justification | Operational audit trail |
| SA-07 | Custody wallets are not confused with treasury fee wallets | Separate addresses in `token-custody.json` |
| SA-08 | `RewardsManagerV2` receives only operational funding, not full 6M reserve | Incremental funding policy |
| SA-09 | No allocation vault contracts implies no on-chain bucket enforcement | Accepted trade-off; compensated by wallet segregation + accounting |
| SA-10 | Founder key compromise is Phase 1 primary risk | Hardware wallet, backup, recovery procedures |

### Residual risks (accepted under Phase 1)

| Risk | Severity | Notes |
|------|----------|-------|
| Founder key compromise | High | Mitigated by hardware wallet + backup procedures |
| Single-point-of-control | Medium | Accepted during founder-led stage; Phase 2 migration path documented |
| No on-chain vesting for private allocation | Medium | Vesting enforced off-chain / future phase |
| Deployer retains 100% until allocation transfers | High (current) | Resolved by allocation transfer execution |

---

## Related Documents

| Document | Purpose |
|----------|---------|
| `docs/governance/TOKEN_CUSTODY_PLAN.md` | Per-wallet purpose, control, and restrictions |
| `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md` | Transfer sequence and validation |
| `docs/governance/CUSTODY_WALLET_DESIGN.md` | Phase 1 wallet design |
| `docs/governance/MULTISIG_STRUCTURE.md` | Phase 2 governance options and protocol Safe context |
| `TOKENOMICS_IMPLEMENTATION_AUDIT.md` | Audit findings motivating this architecture |
| `deployments/sepolia-v2/token-custody.json` | Machine-readable registry |

---

## Revision History

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-06-05 | STEP 46B.1 — Option A+ architecture lock |
| 1.1 | 2026-06-05 | STEP 46B.REVISION — Phase 1 founder control model; Phase 2 migration path |

**Locked for Phase 1.** No contract changes under this decision.
