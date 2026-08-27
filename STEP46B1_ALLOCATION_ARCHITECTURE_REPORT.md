# STEP 46B.1 — Allocation Architecture Report

**Generated:** 2026-06-05  
**Revised:** 2026-06-05 (STEP 46B.REVISION)  
**Step:** 46B.1 — Token Allocation Architecture Lock  
**Verdict:** **ARCHITECTURE LOCKED** — Revised for Phase 1 founder control  
**Execution in this step:** Documentation only — no transfers, no contract changes, no deployment

---

## Executive Summary

Following `TOKENOMICS_IMPLEMENTATION_AUDIT.md`, Goldbit locked **Option A+ (Wallet Segregation + Documented Allocation)** as the token custody architecture. The 10,000,000 GBIT supply cap remains enforced by `GoldbitToken.MAX_SUPPLY`. Allocation buckets (500K / 6M / 3.5M) are implemented through **dedicated founder-controlled custody wallets** during Phase 1 — not through new vault contracts or assumed multisig committees.

**STEP 46B.REVISION** updated this architecture to reflect Goldbit's operational reality as a founder-led project with no governance committee, board, or independent signers.

---

## Current Deployment State

| Field | Value |
|-------|-------|
| Network | Sepolia (`chainId` 11155111) |
| `GoldbitToken` | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` |
| Founder/Deployer | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Founder GBIT balance | **10,000,000 (100%)** |
| `totalSupply` / `MAX_SUPPLY` | 10,000,000 / 10,000,000 |
| Governance phase | **Phase 1 — Founder Control** |
| Protocol Safes | Deployed infrastructure only — not operational committee |
| Custody wallets | **Not yet provisioned** |

---

## Architecture Decision

### Option A+ — Wallet Segregation + Documented Allocation

| Decision | Detail |
|----------|--------|
| **Adopted** | Dedicated custody wallets per allocation bucket |
| **Phase 1 control** | Founder operational authority |
| **Rejected** | `AllocationVault.sol`, `ReserveVault.sol`, `VestingVault.sol` |
| **Not required (Phase 1)** | Multisig deployment, 3-of-5 custody Safes |
| **Supply enforcement** | `GoldbitToken` only |
| **Contract changes** | None |

---

## Allocation Breakdown

| Bucket | GBIT | % | Custody Wallet | Phase 1 Controller |
|--------|------|---|----------------|-------------------|
| Private Allocation | 500,000 | 5% | Private Allocation Wallet (TBD) | Founder |
| Ecosystem Reserve | 6,000,000 | 60% | Ecosystem Reserve Wallet (TBD) | Founder |
| Growth Reserve | 3,500,000 | 35% | Growth Reserve Wallet (TBD) | Founder |
| **Total** | **10,000,000** | **100%** | — | — |

**Invariant:** `500,000 + 6,000,000 + 3,500,000 = 10,000,000` — verified.

---

## Custody Model (revised)

```
┌─────────────────────────────────────────────────────────────┐
│                    GoldbitToken (10M cap)                    │
└──────────────────────────┬──────────────────────────────────┘
                           │
              Founder/bootstrap (current: 10M GBIT)
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │ Private 500K │ │ Ecosystem 6M │ │ Growth 3.5M  │
  │ Founder ctrl │ │ Founder ctrl │ │ Founder ctrl │
  └──────────────┘ └──────────────┘ └──────────────┘
```

---

## Phase 1 vs Phase 2

| Aspect | Phase 1 (current) | Phase 2 (future) |
|--------|-------------------|------------------|
| Operator | Founder | TBD when governance expansion activated |
| Custody control | Founder hardware wallets / dedicated EOAs | May adopt multisig, timelock, or board |
| Multisig requirement | None | Optional — 2-of-3, 3-of-5, or other |
| Protocol Safes | Deployed, not operational committee | May assume ownership migration role |
| Commitment to future model | None | Selected when triggers met |

---

## Security Rationale (Phase 1)

| Control | Mechanism | Benefit |
|---------|-----------|---------|
| Supply cap | `MAX_SUPPLY` immutable | No inflation |
| Wallet segregation | Three separate addresses | Bucket accountability |
| Hardware wallet | Recommended custody | Key security |
| Offline backup | Required | Recovery capability |
| Documented releases | Allocation register | Audit trail |
| No new contracts | Option A+ | No additional audit surface |

### Accepted Phase 1 risks

| Risk | Mitigation |
|------|------------|
| Founder key compromise | Hardware wallet + backup + recovery procedures |
| Single-point-of-control | Accepted during founder-led stage; Phase 2 path documented |
| No on-chain bucket enforcement | Wallet segregation + accounting |

---

## Deliverables Produced

| # | Document | Path | Status |
|---|----------|------|--------|
| 1 | Token Allocation Architecture | `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md` | ✅ Revised v1.1 |
| 2 | Token Custody Plan | `docs/governance/TOKEN_CUSTODY_PLAN.md` | ✅ Revised v1.1 |
| 3 | Token Custody Implementation Plan | `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md` | ✅ Revised v1.1 |
| 4 | This report | `STEP46B1_ALLOCATION_ARCHITECTURE_REPORT.md` | ✅ Revised |

---

## Final Verdict

# ARCHITECTURE LOCKED (REVISED)

**Option A+ with Phase 1 Founder Control** is the approved Goldbit token allocation architecture. Documentation reflects operational reality. No on-chain activity occurred.

**Next step:** STEP 46B.4 — Provision custody wallets and execute allocation transfers.

---

*STEP 46B.1 complete. Revised by STEP 46B.REVISION.*
