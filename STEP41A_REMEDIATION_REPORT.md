# STEP 41A — Sepolia Blocker Remediation Report

**Date:** 2026-06-04  
**Scope:** Priority 1 operational blockers from `SEPOLIA_READINESS_REPORT.md`  
**Constraints honored:** No protocol logic changes, no deployment, no ownership migration, no contract patches implemented

---

## Task Summary

| Task | Description | Result |
|------|-------------|--------|
| 1 | Oracle bootstrap review + recommendation | **PASS** |
| 2 | Correct deployment sequence runbook | **PASS** |
| 3 | Production-ready `feeds.manifest.json` template | **PASS** |
| 4 | GoldbitToken custody plan | **PASS** |
| 5 | Rollback & incident procedure | **PASS** |
| 6 | Environment configuration review | **PASS** |

---

## Task 1 — Oracle Bootstrap Procedure

**PASS**

**Deliverable:** `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`

| Item | Outcome |
|------|---------|
| Current behaviour documented | `registerAssetFeed` is `onlyOwner`; not in executor allowlist |
| Post-migration behaviour documented | New asset registration blocked after ownership migration |
| Risks assessed | Mis-timed migration = irreversible registration lockout |
| Recommendation | **Option B** long-term (governance-executable); **Option A** operationally for STEP 42 |
| Minimal patch proposal | `ORACLE_REGISTER_ASSET_V1` — documented, **not implemented** |

**Decision for STEP 42:** Register all feeds in deployment sequence step 3 (pre-migration). Approve contract patch separately if post-migration registration is required.

---

## Task 2 — Correct Deployment Sequence

**PASS**

**Deliverable:** `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`

| Step | Documented |
|------|------------|
| 1. Deploy contracts | ✅ `npm run deploy:sepolia-v2` |
| 2. Deploy adapters | ✅ Per-feed Chainlink/Pyth adapter deploy |
| 3. Register oracle feeds | ✅ Deployer `registerAssetFeed` pre-migration |
| 4. Validate feeds | ✅ Health + price checks |
| 5. Configure treasury addresses | ✅ Env + on-chain verification |
| 6. Configure guardian multisig | ✅ Env + pre-migration checks |
| 7. Configure governance multisig | ✅ Env + pre-migration checks |
| 8. Ownership migration | ✅ Dry-run + live commands |
| 9. Ownership validation | ✅ `validate:ownership-v2` |
| 10. Final system validation | ✅ Smoke checklist |

**Also updated:** `deployments/sepolia-v2/README.md` — corrected oracle guidance; links to canonical runbook.

---

## Task 3 — Populate feeds.manifest.json

**PASS**

**Deliverable:** `deployments/sepolia-v2/feeds.manifest.json` (v1.1)

| Requirement | Status |
|-------------|--------|
| No invented addresses | ✅ All `aggregator` and `adapter` = `"TBD"` |
| Assets covered | ✅ GOLD, OUSG, bIB01, USDC, USDS, PYUSD, BTC, ETH, SILVER, PLATINUM |
| Primary + backup per asset | ✅ 20 feed entries (Chainlink primary, Pyth backup) |
| `expectedOracle` documented | ✅ Per entry |
| `feedDecimals` documented | ✅ 8 (verify at wiring — schema notes adapter outputs 18) |
| `heartbeat` documented | ✅ 3600 primary / 60 backup |
| Schema documentation | ✅ Top-level `schema` object |

**Note:** `OUSG`, `bIB01`, `USDS`, `PYUSD` are not hardcoded constants in `OracleManagerV2` but register via `bytes32` asset id — valid at registration time.

---

## Task 4 — GoldbitToken Custody Review

**PASS**

**Deliverable:** `docs/reviews/TOKEN_CUSTODY_PLAN.md`

| Item | Outcome |
|------|---------|
| 10M GBIT initial ownership | Deployer (constructor mint) |
| Deployer custody risks | Documented |
| Treasury custody path | Manual `transfer` to treasury wallets / RewardsManager |
| Reserve custody recommendation | ≥70% to reserve multisig before public announcement |
| Implementation | **None** — plan only |

---

## Task 5 — Rollback & Incident Procedure

**PASS**

**Deliverable:** `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md`

| Scenario | Covered |
|----------|---------|
| Deployment failure | ✅ Redeploy policy |
| Oracle failure | ✅ Pre/post migration paths |
| Ownership migration failure | ✅ Partial state recovery |
| Misconfigured multisig | ✅ Detection + recovery |
| Emergency pause | ✅ State machine procedure |
| Validation failure | ✅ Triage table |
| General recovery flow | ✅ Mermaid + comms template |

---

## Task 6 — Environment Configuration Review

**PASS**

**Deliverable:** Updated `.env.example`

| Variable (requested) | Present | Script consumer |
|---------------------|---------|-----------------|
| `GOVERNANCE_MULTISIG` | ✅ | Alias — scripts read `GOVERNANCE_MULTISIG_ADDRESS` |
| `GUARDIAN_MULTISIG` | ✅ | Alias — scripts read `GUARDIAN_MULTISIG_ADDRESS` |
| `OPERATIONS_TREASURY` | ✅ | Alias — scripts read `TREASURY_OPS_WALLET` |
| `DEVELOPMENT_TREASURY` | ✅ | Alias — `TREASURY_DEV_WALLET` |
| `EMERGENCY_TREASURY` | ✅ | Alias — `TREASURY_EMERGENCY_WALLET` |
| `INSURANCE_TREASURY` | ✅ | Alias — `TREASURY_INSURANCE_WALLET` |
| `GROWTH_TREASURY` | ✅ | Alias — `TREASURY_GROWTH_WALLET` |
| `SEPOLIA_RPC_URL` | ✅ | `hardhat.config.js`, deploy script |
| `DEPLOYER_PRIVATE_KEY` | ✅ | Alias — Hardhat reads `PRIVATE_KEY` |

**Missing / not wired (documented, not blockers):**

| Variable | Status |
|----------|--------|
| `RESERVE_MULTISIG` | Added to `.env.example` — custody plan only; no script reads it yet |
| Short-name aliases (`GOVERNANCE_MULTISIG`, `OPERATIONS_TREASURY`, etc.) | **Not read by scripts** — operators must set `*_ADDRESS` / `TREASURY_*_WALLET` or duplicate values |
| `DEPLOYER_PRIVATE_KEY` | **Not read by Hardhat** — must mirror `PRIVATE_KEY` |

**Recommendation for STEP 42:** Set both canonical script names and operator aliases to the same values in `.env`.

---

## Files Created

| File |
|------|
| `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md` |
| `docs/reviews/TOKEN_CUSTODY_PLAN.md` |
| `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` |
| `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md` |
| `STEP41A_REMEDIATION_REPORT.md` |

## Files Modified

| File | Change |
|------|--------|
| `deployments/sepolia-v2/feeds.manifest.json` | v1.1 — 10 assets, TBD addresses, schema |
| `deployments/sepolia-v2/README.md` | Canonical runbook links; fixed oracle guidance |
| `.env.example` | Multisig, treasury, deployer placeholders |

## Files Not Modified (by design)

- All `contracts/**` — no protocol logic changes
- All `test/**` — no test changes
- `scripts/**` — no script changes (env alias wiring deferred to STEP 42 if approved)

---

## Remaining Blockers Before First Sepolia Deployment

These are **execution-time** blockers — documentation cannot resolve them:

| # | Blocker | Owner | Blocks STEP 42? |
|---|---------|-------|-----------------|
| 1 | Sepolia contracts not deployed | Operator | No — STEP 42 is deploy |
| 2 | `TBD` feed addresses need verified Sepolia Chainlink/Pyth sources | Operator | Yes — before step 3 |
| 3 | Guardian + governance Safes not deployed on Sepolia | Operator | Yes — before step 8 |
| 4 | Treasury wallet addresses not finalized | Operator | Yes — before step 1 (recommended) |
| 5 | `PRIVATE_KEY` deployer funded with Sepolia ETH | Operator | Yes — step 1 |
| 6 | `ORACLE_REGISTER_ASSET_V1` not implemented | Engineering (optional) | No — if all feeds bootstrapped pre-migration |
| 7 | Feed registration helper script | Engineering (P2) | No — manual registration documented |
| 8 | Etherscan verification script | Engineering (P2) | No — manual verify possible |
| 9 | GBIT custody transfers | Operator | No — before public announcement, not before deploy |

---

## P1 Blocker Resolution Matrix

| P1 blocker (STEP 41) | 41A resolution |
|----------------------|----------------|
| Oracle bootstrap procedure undefined | ✅ `ORACLE_BOOTSTRAP_REVIEW.md` + runbook step 3 |
| Incorrect deployment sequence / README | ✅ `SEPOLIA_DEPLOYMENT_SEQUENCE.md` + README fix |
| Feed manifest incomplete | ✅ 10-asset template with TBD |
| GoldbitToken custody undefined | ✅ `TOKEN_CUSTODY_PLAN.md` |
| No rollback procedure | ✅ `SEPOLIA_ROLLBACK_PLAN.md` |
| `.env.example` incomplete | ✅ Updated with all requested placeholders |

---

## Final Status

# READY FOR STEP 42

All Priority 1 **operational documentation blockers** are remediated. The repository has canonical runbooks, corrected oracle guidance, a production-ready feed template, custody and rollback plans, and a complete `.env.example`.

STEP 42 may proceed with:

1. Operator `.env` configuration (real addresses and keys)
2. `npm run deploy:sepolia-v2`
3. Execution of `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` steps 2–10

**Pending explicit approval (not required for STEP 42 deploy):**

- `ORACLE_REGISTER_ASSET_V1` contract patch (`docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`)
- Script env alias unification (`GOVERNANCE_MULTISIG` → auto-map to `GOVERNANCE_MULTISIG_ADDRESS`)

---

*No deployment or ownership migration was performed in STEP 41A.*
