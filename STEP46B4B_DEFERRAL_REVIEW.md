# STEP 46B.4B — Custody Implementation Deferral Review

**Generated:** 2026-06-05  
**Type:** Read-only analysis — no changes made  
**Scope:** Evaluate deferring custody wallet address substitution and allocation transfers (STEP 46B.5) until after full Sepolia protocol validation (STEP 47 / STEP 48)

---

## Executive Summary

**Custody allocation transfers are not a functional blocker** for Sepolia protocol validation, oracle testing, ownership migration, or end-to-end protocol verification. No deployed contract requires GBIT to be segregated into the three allocation buckets before those steps can proceed.

**Recommendation: OPTION A** — Proceed to STEP 47 and STEP 48 while 10,000,000 GBIT remains in the deployer wallet. **Defer allocation transfers (STEP 46B.5) until pre-audit**, after full Sepolia protocol validation is complete and custody addresses are finalized on hardware wallets.

---

## Current Sepolia Status

| Layer | Status | Notes |
|-------|--------|-------|
| Protocol deployment (STEP 45) | ✅ Complete | 10/10 contracts on Sepolia |
| Oracle feed registration (STEP 46) | ✅ Complete | BTC, ETH, USDC registered |
| Oracle resolution (STEP 46A) | ✅ External testnet issue | Failover works; testnet exception documented |
| Ownership migration (STEP 47) | ☐ Pending | `ownershipStatus: pending` — deployer owns all modules |
| Custody structure (STEP 46B.4) | ✅ Provisioned | Placeholder IDs only; **no on-chain addresses** |
| Allocation transfers (STEP 46B.5) | ☐ Not executed | Deployer holds **10,000,000 GBIT (100%)** |
| Governance phase | Phase 1 founder control | No operational governance committee |
| Protocol Safes | Deployed, inactive | Future migration infrastructure |

**Deployer/founder EOA:** `0x411e9a6fD5347C3705C91B81ef3548406D055218`  
**Wallet type:** Hardhat local software key (not hardware wallet)

---

## Current Test Objectives (inferred from project sequence)

| Objective | Depends on custody transfers? |
|-----------|------------------------------|
| Validate deployed contract wiring | ❌ No |
| Oracle feed registration and failover | ❌ No |
| `getValidatedPrice()` on Sepolia | ❌ No |
| Ownership migration to protocol Safes / executor | ❌ No |
| Post-migration ownership validation | ❌ No |
| Emergency pause / resume flows | ❌ No |
| Governance proposal lifecycle (post-migration) | ❌ No |
| Treasury fee distribution (ETH/ERC20) | ❌ No |
| Rewards claim flow (optional E2E) | ⚠️ Partial — needs **some** GBIT in `RewardsManagerV2`, not bucket segregation |
| Allocation bucket accounting on-chain | ❌ No — not enforced by contracts |
| Supply cap verification (`totalSupply == 10M`) | ❌ No — works with deployer holding 100% |

**STEP 48** is not explicitly defined in repository documentation. For this review, **STEP 48 is interpreted as full Sepolia protocol validation and end-to-end verification** (deployment runbook Step 10: ownership validation, oracle reads, emergency state, governance timelock, supply checks, optional rewards smoke test).

---

## Architecture Review

### Token custody architecture (Phase 1)

| Element | Current state | Validation dependency |
|---------|---------------|----------------------|
| 500K / 6M / 3.5M buckets | Documented in `token-custody.json` | None on-chain |
| Custody wallet addresses | TBD placeholders | Not required for protocol tests |
| Founder control | Documented | Operational, not contract-enforced |
| `GoldbitToken` | No Ownable; holder-based | Independent of module ownership |

Allocation buckets are **operational accounting targets**, not smart-contract prerequisites. `TOKENOMICS_IMPLEMENTATION_AUDIT.md` confirms only the 10M supply cap is on-chain enforced.

### Ownership architecture

| Element | Current state | GBIT relationship |
|---------|---------------|-------------------|
| All Ownable modules | Deployer-owned | Independent of GBIT location |
| `transfer-ownership-v2.js` | Transfers 7 Ownable contracts | **Explicitly excludes `GoldbitToken`** |
| Target post-47 owners | Guardian Safe, Governance Safe, Executor | No GBIT custody role |
| Phase 1 policy | Ownership migration may be deferred | Unrelated to token bucket location |

**Ownership migration and GBIT custody are orthogonal paths.** STEP 47 changes module `owner()` addresses; it does not move GBIT.

---

## Question 1 — Can STEP 47 and STEP 48 proceed safely with 10M GBIT in deployer?

### Answer: **Yes**

| Concern | Assessment |
|---------|------------|
| Ownership migration blocked? | **No** — script does not touch `GoldbitToken` |
| Oracle testing blocked? | **No** — oracle stack has no GBIT balance dependency |
| Post-migration validation blocked? | **No** — `validate-ownership-v2` checks `owner()`, not token balances |
| E2E protocol tests blocked? | **No** — integration tests fund contracts ad hoc from token holder |
| Supply integrity risk? | **No** — `totalSupply` unchanged regardless of holder |
| Redeploy complication? | **Lower risk** — consolidated holder simplifies recovery if validation finds stack issues |

### Caveats (non-blocking)

| Caveat | Severity | Notes |
|--------|----------|-------|
| Deployer holds admin + 100% GBIT | Operational | Acceptable for **testnet validation**; not ideal for public mainnet narrative |
| Phase 1 defers ownership migration | Policy | STEP 47 may be deferred for **governance reasons** (no independent signers), not because of GBIT location |
| STEP 46A already endorsed STEP 47 | Precedent | Oracle resolution report: proceed under testnet exception |

**Verdict:** GBIT remaining in deployer is **safe for protocol validation purposes**. Security posture is weaker for investor presentation, but that is a **disclosure issue**, not a functional blocker.

---

## Question 2 — Does any current protocol functionality depend on allocation transfers?

### Answer: **No**

| Module | GBIT interaction | Requires bucket transfers? |
|--------|------------------|---------------------------|
| `GoldbitToken` | ERC20 transfers/burns | ❌ No bucket logic |
| `OracleManagerV2` | Price feeds only | ❌ None |
| `RulesEngineV2` | Asset sleeve registration | ❌ None |
| `AllocationEngineV2` | Portfolio BPS targets | ❌ Not GBIT supply buckets |
| `TreasuryManagerV2` | Routes fee revenue (ETH/ERC20) | ❌ Not allocation buckets |
| `RewardsManagerV2` | Holds GBIT for claims | ⚠️ Needs **incremental funding** for reward tests — deployer can `transfer()` any amount without bucket structure |
| `GovernanceV2` / `GovernanceExecutorV2` | Module admin | ❌ None |
| `EmergencyController` | Pause gating | ❌ None |

No contract reads `token-custody.json` or enforces 500K/6M/3.5M balances. Bucket segregation is **documentation and operator discipline only**.

### Optional rewards testing

End-to-end rewards testing requires:

```text
Deployer → transfer(some GBIT) → RewardsManagerV2 → registerParticipant → claimRewards
```

This does **not** require pre-segregating 6M into an Ecosystem Reserve wallet. A small test allocation from the deployer balance is sufficient.

---

## Question 3 — Is custody segregation a blocker?

| Activity | Blocker? | Rationale |
|----------|----------|-----------|
| **Sepolia validation** | ❌ **No** | Supply, ownership, wiring, emergency state — all independent |
| **Oracle testing** | ❌ **No** | Zero GBIT dependency in oracle path |
| **End-to-end testing** | ❌ **No** | Core flows testable; rewards needs ad-hoc funding only |
| **Protocol verification** | ❌ **No** | Contracts verify without bucket segregation |
| **Audit readiness (functional)** | ❌ **No** | Protocol behavior verifiable with deployer-held supply |
| **Audit readiness (presentation)** | ⚠️ **Soft** | Auditors will note 100% deployer concentration — deferral acceptable if disclosed |

**Verdict:** Custody segregation is **not a technical blocker** for any listed validation activity.

---

## Audit Readiness Considerations

| Factor | With deferral (10M in deployer) | With early transfers (46B.5) |
|--------|--------------------------------|------------------------------|
| Supply cap proof | ✅ Same | ✅ Same |
| Bucket segregation evidence | ⚠️ Documented only | ✅ On-chain balances per wallet |
| Founder concentration | ⚠️ Single holder | ⚠️ Still founder-controlled (Phase 1) |
| Protocol module validation | ✅ Unblocked | ✅ Unblocked |
| Redeploy recovery | ✅ Simpler | ⚠️ More complex token position |
| Hardware wallet readiness | ⏳ Can finalize before transfer | May rush address substitution |

**Key insight:** Under Phase 1 founder control, early transfers to three founder wallets **do not materially improve governance decentralization** for auditors — the same founder controls all wallets. The primary audit benefit of early transfer is **on-chain bucket visibility**, which can be achieved immediately before formal audit without blocking protocol validation.

---

## Option Comparison

### OPTION A — Proceed to STEP 47/48; defer custody transfers until pre-audit

| Pros | Cons |
|------|------|
| No protocol functionality blocked | Deployer holds 100% GBIT during validation (disclosed testnet state) |
| Simpler if stack issues require attention | Audit snapshot shows unsegregated supply until pre-audit |
| Custody structure already provisioned (46B.4) | Must complete 46B.5 before investor-facing mainnet |
| Deployer can fund test scenarios flexibly | |
| Aligns with explicit non-prerequisite: ownership ↔ custody independent | |
| Reduces premature address substitution risk | |
| Hardware wallet addresses can be finalized deliberately | |

### OPTION B — Complete custody transfers before STEP 47

| Pros | Cons |
|------|------|
| On-chain bucket balances visible earlier | No functional benefit for protocol/oracle/ownership tests |
| Deployer balance → 0 earlier | Adds 3 irreversible txs before validation complete |
| | Requires finalized hardware wallet addresses now |
| | If validation fails, token position spread across 3 wallets |
| | Phase 1: founder still controls all wallets — limited governance improvement |
| | Does not unblock STEP 47 (already independent) |

---

## Dependency Diagram

```text
STEP 45 Deploy ──► STEP 46 Oracle ──► STEP 46A Resolution
                         │
                         ├──► STEP 47 Ownership migration  (no GBIT dependency)
                         │
                         └──► STEP 48 Full protocol validation  (no GBIT dependency)
                                    │
                                    ▼
                         STEP 46B.5 Allocation transfers  (pre-audit, when ready)
                                    │
                                    ▼
                              Formal audit / mainnet prep
```

**Custody transfers sit on a parallel branch** — not on the critical path for protocol validation.

---

## Recommendation

# OPTION A — Defer custody transfers until pre-audit

### Recommended sequence

| Order | Step | GBIT location |
|-------|------|---------------|
| 1 | Complete STEP 47 (ownership migration) — if operator activates per testnet exception | Deployer holds 10M |
| 2 | Complete STEP 48 (full Sepolia protocol / E2E validation) | Deployer holds 10M |
| 3 | Finalize three hardware-wallet custody addresses | Structure ready in JSON |
| 4 | Execute STEP 46B.5 allocation transfers (T1→T2→T3) | Deployer → 0; buckets funded |
| 5 | Pre-audit snapshot + `CUSTODY_PHASE=post` validation | Audit-ready custody state |

### Conditions for deferral

| # | Condition | Status |
|---|-----------|--------|
| 1 | Custody structure provisioned (46B.4) | ✅ Done |
| 2 | Allocation invariant documented | ✅ Done |
| 3 | Deferral disclosed in audit materials | ☐ Operator |
| 4 | 46B.5 scheduled before investor-facing release | ☐ Operator commitment |
| 5 | Hardware wallet addresses finalized before 46B.5 | ☐ Pending |

### What deferral does NOT mean

- ❌ Does not cancel custody architecture — structure remains provisioned
- ❌ Does not permit indefinite 100% deployer holding for mainnet
- ❌ Does not remove pre-audit requirement to execute 46B.5
- ❌ Does not block STEP 47 or STEP 48

---

## Answers Summary

| # | Question | Answer |
|---|----------|--------|
| 1 | Can STEP 47/48 proceed with 10M in deployer? | **Yes — safely for protocol validation** |
| 2 | Any protocol function depends on allocation transfers? | **No** |
| 3 | Is custody segregation a blocker? | **No** for Sepolia validation, oracle, E2E, or protocol verification |
| 4 | Recommended option | **OPTION A** — defer transfers until pre-audit |

---

## Related Documents

- `CURRENT_WALLET_OWNERSHIP_REPORT.md`
- `STEP46B4_CUSTODY_PROVISIONING_REPORT.md`
- `STEP46A_ORACLE_RESOLUTION_REPORT.md`
- `TOKENOMICS_IMPLEMENTATION_AUDIT.md`
- `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`

---

*Read-only review. No contracts, documentation, or on-chain state modified.*
