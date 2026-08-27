# Goldbit — Mainnet Engineering Gap Analysis

**Generated:** 2026-06-06  
**Type:** Engineering review only — no code changes  
**Basis:** STEP 47–51, `GOLDBIT_FINAL_STATUS_REVIEW.md`, contracts, tokenomics audit, pre-mainnet register

---

## Scope and Target

| State | Completion | Definition |
|-------|------------|------------|
| **Current** | ~45–50% | Testnet-validated V2 kernel; Phase 1 founder control; tokenomics mostly off-chain |
| **Target** | ~80–90% | Audit-remediated contracts; segregated custody; production ops; mainnet deployed and validated |

**What 80–90% includes:** A defensible Phase 1 mainnet launch — fixed-supply token with enforced operational custody, hardened governance surface, monitored oracles, published audit, mainnet STEP 47/48 pass.

**What 80–90% does not require:** Full asset-management execution (`AssetVault`, rebalance execution), DAO voting, staking, or on-chain vesting for every bucket (multisig custody + disclosure can satisfy Phase 1 if implemented correctly).

**Effort legend**

| Size | Typical duration | Examples |
|------|------------------|----------|
| **Small** | 1–5 days | Scripts, verification, config, targeted tests |
| **Medium** | 1–3 weeks | Contract changes, new action types, monitoring MVP |
| **Large** | 4–12+ weeks | New subsystems, vesting suite, execution layer |

---

## Gap Summary

To move ~45–50% → ~80–90%, Goldbit must close **three parallel tracks**:

1. **Smart-contract hardening** — governance executor completeness, rewards trust model, test depth  
2. **Trust and custody engineering** — hardware keys, bucket segregation, optional vesting wrappers  
3. **Production operations** — audit + remediation, Etherscan, monitoring, mainnet validation  

Tracks 2 and 3 are not optional for 80–90% even though they are not Solidity features.

---

## 1. Missing Features

Ranked by importance toward **80–90% mainnet readiness**. Items marked *(beyond 90%)* are blueprint features not required for the target state.

| Rank | Feature | Why it matters | Effort |
|------|---------|----------------|--------|
| **F1** | **External audit completion + remediation** | Zero third-party validation today; launch blocker | **Large** (4–9 weeks vendor + 2–6 weeks remediation) |
| **F2** | **Token allocation custody enforcement** | 500K/6M/3.5M is policy-only; investor/trust gap | **Medium** (multisig custody + transfers) or **Large** (on-chain vesting per bucket) |
| **F3** | **Governance executor: oracle registration path** | `registerAssetFeed()` has no post-migration governance route (S-05) | **Medium** |
| **F4** | **Governance executor: rewards admin actions** | `RewardsManagerV2` owner functions outside allowlist (S-06) | **Medium** |
| **F5** | **Rewards accrual enforcement** | `updateRewardBalance()` bypasses 5% `calculateRewards()` math (S-04) | **Medium** |
| **F6** | **Mainnet oracle feed set** | BTC/ETH/USDC minimum; XAU/XAG if metals sleeve is in launch scope (STEP 47/49 gap) | **Small–Medium** |
| **F7** | **Mainnet deployment + validation pipeline** | Sepolia proven; mainnet repeat of STEP 47/48 required (PM-09) | **Medium** |
| **F8** | **Protocol-wide release governor** | 5% annual cap is view-only; no transfer-level enforcement | **Large** |
| **F9** | **Automated rewards funding pipeline** | Manual `transfer()` + `updateRewardBalance` today | **Medium** |
| **F10** | **Portfolio rebalance execution** *(beyond 90%)* | `AllocationEngineV2` emits plans only — no trade/sleeve execution | **Large** |
| **F11** | **AssetVault deployment and integration** *(beyond 90%)* | No on-chain protocol asset custody | **Large** |
| **F12** | **DAO voting / staking / referral rewards** *(beyond 90%)* | Reserved storage only | **Large** |
| **F13** | **Upgrade / proxy path** *(beyond 90%)* | Immutable redeploy-only; intentional | **Large** (if pursued) |

### Feature notes from validation

| Source | Confirmed gap |
|--------|---------------|
| STEP 47 | XAU/XAG not registered; governance proposals not executed live |
| STEP 48 | 7-day recovery reset and 48h timelock execution **skipped live** (local only) |
| STEP 49 | Tokenomics WARNING; executor gaps documented |
| Final Status | Rebalance execution, AssetVault, on-chain buckets missing |

---

## 2. Missing Security Controls

Ranked by importance. Mix of **on-chain controls** and **operational security** — both required for 80–90%.

| Rank | Control | Current state | Effort |
|------|---------|---------------|--------|
| **SC1** | **Hardware wallet key segregation** | Software Hardhat deployer holds 100% GBIT + all admin (S-01, S-02) | **Small** (ceremony + migration) |
| **SC2** | **Custody wallet segregation** | Single EOA; transfers not executed (PM-02) | **Medium** (with SC1) |
| **SC3** | **Rewards payout binding to accrual** | Owner discretionary `updateRewardBalance` | **Medium** |
| **SC4** | **Complete governance executor allowlist** | Oracle bootstrap + rewards admin missing | **Medium** |
| **SC5** | **Production monitoring and alerting** | Manual Pyth refresh; no automated oracle/emergency alerts (PM-05) | **Medium** |
| **SC6** | **Etherscan source verification** | Unverified on Sepolia (PM-03, W8) | **Small** |
| **SC7** | **Audit finding closure (Critical/High)** | No audit performed (PM-06) | **Large** |
| **SC8** | **Incident response drill** | Pause → review → resume not drilled (PM-10) | **Small** |
| **SC9** | **Pyth Hermes refresh automation** | Operational dependency; stale backup risk (S-12) | **Small** |
| **SC10** | **Two-step ownership transfer** | OZ5 single-step `transferOwnership` (S-10) | **Small** (contract change) or **N/A** if Phase 1 stays founder-owned |
| **SC11** | **GBIT transfer restrictions / vesting locks** | None by design (S-11) | **Large** (if required for investor story) |
| **SC12** | **Multisig operational governance** | Safes deployed, inactive (S-08) | **Medium** (Phase 2; optional for Phase 1 mainnet) |

### Security controls already present (do not rebuild)

- 10M supply cap (`GoldbitToken`)
- Emergency spec v1.0 gating across modules (STEP 47/48)
- Dual-oracle failover with staleness rejection
- 48h governance timelock (local-tested)
- 7-day recovery confirmation timer (local-tested)
- Claim-from-pool rewards (pre-funded balance check)
- Immutable cross-contract wiring validated

---

## 3. Missing Operational Components

Ranked by importance toward **80–90% mainnet readiness**.

| Rank | Component | Status | Effort |
|------|-----------|--------|--------|
| **O1** | **External audit engagement + report** | Package ready (STEP 50/51); no firm engaged | **Large** (vendor timeline) |
| **O2** | **Hardware wallet migration (PM-01)** | Not started | **Small** |
| **O3** | **Custody transfer execution (PM-02 / STEP 46B.5)** | TBD addresses; 100% on deployer | **Small** (once wallets exist) |
| **O4** | **Monitoring stack (PM-05)** | Not started | **Medium** |
| **O5** | **Etherscan verification — Sepolia then mainnet (PM-03)** | Not started | **Small** |
| **O6** | **Mainnet deploy + STEP 47/48 validation (PM-09)** | Sepolia only | **Medium** |
| **O7** | **Audit remediation workflow** | `AUDITOR_FINDINGS_TRACKER.md` template only | **Medium–Large** (depends on findings) |
| **O8** | **Investor-facing disclosure alignment (PM-12)** | Internal honesty strong; external materials unverified | **Small** |
| **O9** | **Incident response drill (PM-10)** | Not run | **Small** |
| **O10** | **Git release tag for mainnet (PM-11)** | Not tagged | **Small** |
| **O11** | **Rewards pool funding procedure (PM-13)** | Ad hoc | **Small** |
| **O12** | **Allocation release register (PM-14)** | Not operational | **Small** |
| **O13** | **Live time-gated validation (7-day / 48h on Sepolia)** | Skipped STEP 48; local only | **Small** (fork time-warp CI) or **Medium** (scheduled live run) |
| **O14** | **Ownership migration to multisig (PM-04)** | Deferred Phase 2 | **Medium** (not required for Phase 1 80–90%) |

### Operational baseline already strong

- Reproducible validation scripts (`validate-protocol-sepolia-v2`, `validate-e2e-sepolia-v2`)
- Deployment manifests (`addresses.json`, `feeds.manifest.json`, `token-custody.json`)
- Runbooks and governance authority matrix
- Pre-mainnet action register with explicit gates
- 264 passing unit/integration tests

---

## 4. Estimated Development Effort — Consolidated View

| ID | Item | Category | Effort | Moves readiness ~% |
|----|------|----------|--------|---------------------|
| F1 / O1 / SC7 | External audit + remediation | Security + Ops | **Large** | +15–20% |
| F2 / SC2 / O3 | Custody segregation (multisig path) | Feature + Security + Ops | **Medium** | +8–12% |
| F3–F4 / SC4 | Governance executor completion | Feature + Security | **Medium** | +3–5% |
| F5 / SC3 | Rewards accrual enforcement | Feature + Security | **Medium** | +3–5% |
| O4 / SC5 | Monitoring MVP | Ops + Security | **Medium** | +5–8% |
| F6 | Mainnet oracle registration | Feature | **Small–Medium** | +2–3% |
| F7 / O6 | Mainnet deploy + validation | Feature + Ops | **Medium** | +5–8% |
| O5 / SC6 | Etherscan verification | Ops + Security | **Small** | +1–2% |
| O2 / SC1 | Hardware wallet migration | Security + Ops | **Small** | +3–5% |
| O8–O12 | Disclosure, drills, procedures | Ops | **Small** | +2–3% |
| F8 | Protocol-wide release governor | Feature | **Large** | +3–5% (optional for 80%) |
| F10–F13 | Execution layer, DAO, upgrades | Feature | **Large** | N/A for 80–90% target |

**Cumulative realistic path:** Closing F1–F7 + SC1–SC6 + O1–O6 + O8–O10 reaches **~80–88%** without AssetVault, rebalance execution, or DAO.

---

## 5. Recommended Build Order

Highest value first. Phases reflect **dependency order**, not calendar weeks.

### Phase A — Pre-audit engineering (maximize audit ROI)

Do this **before** signing a paid audit. Avoids paying to discover known, fixable design gaps and reduces re-audit scope.

| Order | Work item | Effort | Value |
|-------|-----------|--------|-------|
| **A1** | Etherscan-verify all Sepolia V2 + adapter contracts | Small | Auditors review verified source; faster engagement |
| **A2** | Add `registerAssetFeed` governance executor action type + tests | Medium | Closes S-05; removes "admin EOA outside governance" finding class |
| **A3** | Add rewards admin executor action types + tests | Medium | Closes S-06 |
| **A4** | Wire rewards payout to accrual or cap `updateRewardBalance` increases | Medium | Closes S-04; highest tokenomics-trust fix in deployed scope |
| **A5** | Raise branch coverage on `RewardsManagerV2` and `GovernanceExecutorV2` | Medium | Weak spots (62%/67% lines) are auditor focus areas |
| **A6** | Add fork-based time-warp tests for 48h timelock + 7-day recovery reset in CI | Small | Closes STEP 48 live skip without Sepolia wait |
| **A7** | Freeze audit scope tag; confirm V1/`AssetVault` out-of-scope in handoff | Small | Prevents scope creep billing |

**Phase A outcome:** Audit-ready code at ~90% of maximum audit value. Estimated engineering: **~4–8 weeks**.

---

### Phase B — Audit engagement

| Order | Work item | Effort | Value |
|-------|-----------|--------|-------|
| **B1** | Engage auditor; deliver STEP 50/51 package | Large | Third-party validation |
| **B2** | Triage findings via `AUDITOR_FINDINGS_TRACKER.md` | Medium | Structured remediation |
| **B3** | Resolve all Critical/High; document accepted Medium/Low | Medium–Large | Mainnet gate (PM-06) |

**Phase B outcome:** Published or internal audit report; remediated contract set. Moves readiness **+15–20%**.

---

### Phase C — Trust and custody (parallel with late Phase B)

| Order | Work item | Effort | Value |
|-------|-----------|--------|-------|
| **C1** | Hardware wallet migration (PM-01) | Small | Closes S-02 |
| **C2** | Finalize custody wallet addresses | Small | Unblocks transfers |
| **C3** | Execute STEP 46B.5 allocation transfers (PM-02) | Small | Closes W2/W4 operationally |
| **C4** | Run `validate:token-custody` post-transfer | Small | Evidence for investors/auditors |

**Phase C outcome:** Token supply segregated per documented buckets. Moves readiness **+8–12%**.

*On-chain vesting contracts (Large) substitute for C3–C4 only if investor terms require enforceable cliffs — not mandatory for 80% if multisig custody is executed and disclosed.*

---

### Phase D — Production operations

| Order | Work item | Effort | Value |
|-------|-----------|--------|-------|
| **D1** | Monitoring MVP: emergency state, oracle health, Pyth staleness, sleeve events | Medium | Closes W7/PM-05 |
| **D2** | Hermes refresh automation (cron/Defender) | Small | Closes S-12 operationally |
| **D3** | Incident response drill (PM-10) | Small | Proves runbooks |
| **D4** | Investor disclosure package aligned with Option A+ (PM-12) | Small | Closes optics risk |

**Phase D outcome:** Operable mainnet environment. Moves readiness **+8–12%**.

---

### Phase E — Mainnet launch engineering

| Order | Work item | Effort | Value |
|-------|-----------|--------|-------|
| **E1** | Mainnet deploy (post-remediation code) | Medium | Production network |
| **E2** | Register mainnet oracle feeds incl. metals if in scope (PM-08) | Small–Medium | Closes blueprint metals gap |
| **E3** | Etherscan-verify mainnet contracts | Small | Transparency |
| **E4** | Repeat STEP 47 + STEP 48 on mainnet (PM-09) | Medium | Live proof |
| **E5** | Git tag mainnet release (PM-11) | Small | Reproducibility |

**Phase E outcome:** **~80–90% mainnet readiness** achieved.

---

### Deferred past 90% (do not block launch)

| Item | Effort | Rationale |
|------|--------|-----------|
| Portfolio rebalance execution | Large | Plan-only sufficient for Phase 1 risk kernel |
| AssetVault | Large | Not in Sepolia scope; separate product phase |
| Protocol-wide 5% release governor | Large | Partial rewards fix (A4) may suffice for Phase 1 |
| DAO / staking / referrals | Large | Reserved; not launch-critical |
| Ownership migration to multisig (PM-04) | Medium | Phase 2 trigger; optional if Phase 1 disclosed |

---

## Final Section — Minimum Engineering Roadmap Before Paid External Audit

**Objective:** Spend audit dollars on unknown risks, not on documented gaps the team can fix first.

### Minimum pre-audit engineering (required)

| # | Deliverable | Effort | Why auditors care |
|---|-------------|--------|-------------------|
| 1 | **Sepolia Etherscan verification** (10 core + 6 adapters) | Small | Source-match review; standard auditor expectation |
| 2 | **Governance executor: `registerAssetFeed` action** | Medium | Documented HIGH threat (G-06); otherwise guaranteed finding |
| 3 | **Governance executor: rewards admin actions** | Medium | Documented gap (S-06); post-migration ops broken without it |
| 4 | **Rewards accrual enforcement** | Medium | Core trust-model question in Q&A prep; cosmetic 5% limit today |
| 5 | **Targeted tests: executor + rewards branch paths** | Medium | 54% repo branch coverage undermines confidence |
| 6 | **CI time-warp tests: 48h timelock + 7-day recovery** | Small | STEP 48 live skips become evidenced automation |

**Estimated pre-audit engineering:** **4–8 weeks** (one engineer, assuming no scope expansion).

### Explicitly not pre-audit engineering (do after audit or in parallel ops)

| Item | Reason to defer |
|------|-----------------|
| Hardware wallet migration | Operational; does not change contract logic under audit |
| Custody transfers | On-chain policy enforcement; auditors will note centralization regardless until done — but fixing contracts first avoids re-audit |
| Monitoring stack | Post-audit ops; not smart-contract scope |
| Mainnet deployment | Audit should target final remediated bytecode |
| AssetVault / rebalance execution | Out of audit scope; would explode timeline and cost |
| On-chain vesting suite | Large; acceptable as disclosed centralization finding for Phase 1 if custody plan is honest |
| Ownership multisig migration | Phase 2; documented and accepted |

### Pre-audit exit criteria (engage auditor when all true)

- [ ] Sepolia contracts Etherscan-verified  
- [ ] Executor allowlist includes oracle registration + rewards admin  
- [ ] Rewards accrual bypass closed or materially capped with tests  
- [ ] `RewardsManagerV2` line coverage ≥ 80%; `GovernanceExecutorV2` line coverage ≥ 80%  
- [ ] Time-warp integration tests pass for timelock execution and recovery reset  
- [ ] Audit scope frozen to V2 Sepolia stack (V1/`AssetVault` excluded)  
- [ ] STEP 50/51 package updated to reflect post-A engineering changes  

### What maximum audit value looks like

An auditor arriving after Phase A reviews **stable, verified bytecode** where:

- Governance surface is **complete for declared post-migration ops**  
- Rewards economics are **not trivially bypassable by owner**  
- Time-dependent paths are **test-evidenced**, not only documented  
- Centralization and Option A+ tokenomics are **disclosed honestly** — auditors validate disclosure accuracy, not surprise gaps  

Paying for audit **before** Phase A means paying to produce findings the team already documented in STEP 49–51 — executor gaps (S-05, S-06), rewards trust model (S-04), weak coverage (W9). That is **low marginal value**.

Paying for audit **after** Phase A + **before** mainnet deploy means findings target real unknowns: reentrancy edges, oracle failover corner cases, emergency gate omissions, recovery timer bugs.

### Path to 80–90% after audit

```text
Phase A (pre-audit engineering)     →  ~55–60% mainnet readiness
Phase B (audit + remediation)       →  ~70–75%
Phase C (custody + HW keys)         →  ~78–82%
Phase D (monitoring + drills)       →  ~83–87%
Phase E (mainnet deploy + validate) →  ~85–90%
```

---

## Honest Constraints

1. **No amount of engineering replaces a completed audit** for 80–90% readiness — F1/O1 is the largest single gap.  
2. **Option A+ tokenomics** can reach 80% with multisig custody + disclosure; on-chain vesting is required only if investor terms demand it (pushes toward 90%+).  
3. **Blueprint-complete protocol** (AssetVault, execution, DAO) is **~30–35%** today and is a **separate program** from mainnet Phase 1.  
4. STEP 47/48 **PASS** validates testnet behaviour — they do not close custody, audit, or monitoring gaps identified in STEP 49 and the final status review.

---

*Engineering gap analysis only. No code changes. No additional documentation packages beyond this report.*
