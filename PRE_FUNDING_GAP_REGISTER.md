# Pre-Funding Gap Register — Goldbit Protocol

**Version:** 1.0  
**Date:** 2026-06-06  
**Purpose:** Record gaps that funding is intended to close before mainnet or regulated launch  
**Basis:** STEP 47–53, `MAINNET_GAP_ANALYSIS.md`, `PRE_MAINNET_ACTION_REGISTER.md`  
**Status:** Engineering validation complete; funding gates open

---

## Register Legend

| Priority | Meaning |
|----------|---------|
| **P0** | Must close before mainnet or regulated retail exposure |
| **P1** | Should close before mainnet; high risk if deferred |
| **P2** | Should close before or immediately after mainnet |
| **P3** | Post-launch / Phase 2 |

| Funding category | Typical use |
|------------------|-------------|
| **Audit** | Third-party security review |
| **Ops** | Keys, custody, monitoring, staff |
| **Legal** | Regulatory, disclosure, entity |
| **Engineering** | Remediation, mainnet deploy, tooling |
| **Infra** | RPC, indexing, alerting services |

---

## P0 — Funding Blockers

| ID | Gap | Current state | Funding need | Est. effort | Owner |
|----|-----|---------------|--------------|-------------|-------|
| **PF-01** | External smart-contract audit | Package ready (STEP 50/51); **no engagement** | Audit firm fees $40K–$120K+ | 6–12 weeks | Engineering + Ops |
| **PF-02** | Audit remediation | N/A until PF-01 | Engineering time | 2–6 weeks post-audit | Engineering |
| **PF-03** | Hardware wallet + key ceremony | Software Hardhat deployer key | Devices + procedure | 1–2 weeks | Operator |
| **PF-04** | Custody transfer execution (STEP 46B.5) | 100% GBIT on deployer | Ops + gas | 1 week | Operator |
| **PF-05** | Investor/regulatory disclosure alignment | Internal honesty strong; external materials unverified | Legal counsel | 2–4 weeks | Legal |
| **PF-06** | Published audit report (summary minimum) | None | Included in PF-01 | Post-audit | Legal/Ops |

---

## P1 — High Priority (Pre-Mainnet)

| ID | Gap | Current state | Funding need | Est. effort |
|----|-----|---------------|--------------|-------------|
| **PF-07** | Etherscan verification (Sepolia + mainnet) | API key not configured | API key + engineering | Small |
| **PF-08** | Production monitoring stack | Manual oracle refresh only | Defender/Forta/custom + on-call | Medium (2–4 weeks) |
| **PF-09** | Incident response drills | Runbooks exist; not drilled | Ops time | Small |
| **PF-10** | Mainnet deployment + validation | Sepolia only | Engineering + gas | Medium (2–3 weeks) |
| **PF-11** | Mainnet oracle feeds (incl. metals if in scope) | BTC/ETH/USDC on Sepolia; XAU/XAG not | Engineering + ops | Small–Medium |
| **PF-12** | MLR / FCA regulatory pathway (if UK) | Not in repo | Legal + compliance | Medium–Large |

---

## P2 — Recommended (Launch Window)

| ID | Gap | Current state | Funding need | Est. effort |
|----|-----|---------------|--------------|-------------|
| **PF-13** | Ownership → executor or multisig (Phase 2) | Deployer owns all modules | Ops + governance design | Medium |
| **PF-14** | Rewards pool funding procedure (operational) | Manual | Ops documentation + capital | Small |
| **PF-15** | Allocation release register (off-chain ops) | Not operational | Ops tooling | Small |
| **PF-16** | Git release tagging + reproducible builds | Partial | Engineering | Small |
| **PF-17** | Branch coverage improvement (executor, rewards) | ~56% repo branches | Engineering | Medium |

---

## P3 — Post-Launch / Phase 2

| ID | Gap | Notes |
|----|-----|-------|
| **PF-18** | Portfolio rebalance execution | Large engineering; not required for Phase 1 kernel |
| **PF-19** | AssetVault deployment | Large; separate product phase |
| **PF-20** | On-chain vesting per allocation bucket | Large if investor terms require |
| **PF-21** | Protocol-wide 5% release governor | Large |
| **PF-22** | DAO voting / staking | Large |
| **PF-23** | Upgradeable proxy path | Architectural change; not planned |

---

## Closed by STEP 52/53 (No Funding Required)

| ID | Gap | Resolution |
|----|-----|------------|
| ~~PF-E01~~ | Governance executor: `registerAssetFeed` | STEP 52 + Sepolia deploy |
| ~~PF-E02~~ | Governance executor: rewards admin | STEP 52 + Sepolia deploy |
| ~~PF-E03~~ | Rewards `updateRewardBalance` accrual bypass | STEP 52 hardening |
| ~~PF-E04~~ | Sepolia bytecode drift | STEP 53 alignment |
| ~~PF-E05~~ | Time-warp test evidence (48h / 7-day) | `TimeWarpProtocol.test.js` |
| ~~PF-E06~~ | Test suite expansion | 287 passing |

---

## Funding Allocation Model (Indicative)

Indicative ranges for planning — not quotes.

| Category | Low | High | Notes |
|----------|-----|------|-------|
| Smart-contract audit | $40,000 | $120,000 | Scope: V2 stack + adapters |
| Audit remediation engineering | $15,000 | $50,000 | Depends on findings |
| Legal / regulatory (UK entry) | $25,000 | $100,000+ | Entity-dependent |
| Operations (12-month runway segment) | $50,000 | $150,000 | Monitoring, keys, ops staff |
| Mainnet deployment + validation | $5,000 | $15,000 | Gas + engineering |
| **Indicative pre-mainnet subtotal** | **$135,000** | **$435,000** | Excludes ongoing payroll |

Funding does **not** purchase mainnet readiness without completing P0 items.

---

## Gate Sequence (Funding → Launch)

```text
Funding secured
    → PF-01 External audit
    → PF-02 Remediation
    → PF-03 Hardware keys
    → PF-04 Custody transfers
    → PF-07 Etherscan verify
    → PF-08 Monitoring
    → PF-10 Mainnet deploy + STEP 47/48
    → PF-05/06 Disclosure + audit publication
    → Mainnet gate review (PRE_MAINNET_ACTION_REGISTER)
```

---

## Completion Tracking

| Priority | Total | Open | Closed |
|----------|-------|------|--------|
| P0 | 6 | 6 | 0 |
| P1 | 6 | 6 | 0 |
| P2 | 5 | 5 | 0 |
| P3 | 6 | 6 | 0 |
| Engineering (STEP 52/53) | 6 | 0 | 6 |

---

## Cross-References

| Register | Relationship |
|----------|--------------|
| `PRE_MAINNET_ACTION_REGISTER.md` | Operational checklist (PM-01–PM-14) |
| `MAINNET_GAP_ANALYSIS.md` | Engineering gap analysis |
| `AUDITOR_FINDINGS_TRACKER.md` | Post-audit triage (empty template) |
| `INVESTOR_TECHNICAL_DUE_DILIGENCE.md` | Investor-facing summary |

---

*Pre-funding gap register. Factual. Updated post STEP 53.*
