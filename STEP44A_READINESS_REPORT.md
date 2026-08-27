# STEP 44A — Pre-Deployment Readiness Report

**Date:** 2026-06-04  
**Scope:** Final validation before first Sepolia deployment  
**Constraints:** No Sepolia deploy, no ownership migration, no contract changes  
**Test baseline:** 264 passing (`npm test`)

---

## Executive Summary

| Area | Result |
|------|--------|
| Environment | **FAIL** |
| Deployment scripts | **PASS** |
| Ownership scripts | **PASS** |
| Feed bootstrap | **FAIL** |
| Cost estimate | **PASS** |
| Go/No-Go | **DO NOT DEPLOY** |

**Framework and tooling are ready.** Operator prerequisites (`.env`, multisigs, live feed addresses, Sepolia deploy) are **not** satisfied.

---

## Environment

**Result: FAIL**

### Check performed

| Variable (requested) | Canonical script name | `.env` present | Value set |
|---------------------|----------------------|----------------|-----------|
| `SEPOLIA_RPC_URL` | `SEPOLIA_RPC_URL` | ❌ No `.env` file | ❌ |
| `PRIVATE_KEY` | `PRIVATE_KEY` | ❌ | ❌ |
| `ETHERSCAN_API_KEY` | `ETHERSCAN_API_KEY` | ❌ | ❌ |
| `GUARDIAN_MULTISIG_ADDRESS` | `GUARDIAN_MULTISIG_ADDRESS` | ❌ | ❌ |
| `GOVERNANCE_MULTISIG_ADDRESS` | `GOVERNANCE_MULTISIG_ADDRESS` | ❌ | ❌ |
| `TREASURY_OPS_WALLET` | `TREASURY_OPS_WALLET` | ❌ | ❌ |
| `TREASURY_GROWTH_WALLET` | `TREASURY_GROWTH_WALLET` | ❌ | ❌ |
| `TREASURY_INSURANCE_WALLET` | `TREASURY_INSURANCE_WALLET` | ❌ | ❌ |
| `TREASURY_DEVELOPMENT_WALLET` | `TREASURY_DEV_WALLET` ⚠️ | ❌ | ❌ |
| `TREASURY_EMERGENCY_WALLET` | `TREASURY_EMERGENCY_WALLET` | ❌ | ❌ |

### Findings

| ID | Finding | Severity |
|----|---------|----------|
| E-01 | **`.env` file does not exist`** in workspace — only `.env.example` with empty placeholders | 🔴 Blocking |
| E-02 | `deployments/sepolia-v2/addresses.json` — all addresses `null`, `deployedAt: null` | 🔴 Blocking |
| E-03 | Naming mismatch: audit lists `TREASURY_DEVELOPMENT_WALLET`; deploy script reads `TREASURY_DEV_WALLET` (documented in `.env.example`) | 🟡 Warning |
| E-04 | `ETHERSCAN_API_KEY` optional for deploy but required for verification | 🟡 Warning |

### Remediation before deploy

```bash
cp .env.example .env
# Fill all required values — use TREASURY_DEV_WALLET (not TREASURY_DEVELOPMENT_WALLET)
```

---

## Deployment Scripts

**Result: PASS**

**Reviewed:** `scripts/deploy/deploy-sepolia-v2.js`

| Check | Status |
|-------|--------|
| Deterministic deployment order | ✅ Token → EC → Oracle → Rules+RC (nonce pred) → Allocation → Treasury → Rewards → Gov+Executor (nonce pred) |
| Network guard (`sepolia` only) | ✅ |
| Env guards (`SEPOLIA_RPC_URL`, `PRIVATE_KEY`, `chainId 11155111`) | ✅ |
| Address recording in `addresses` object | ✅ All 10 contracts |
| Manifest write (`deployments/sepolia-v2/addresses.json`) | ✅ Nested schema with metadata |
| Deployment report (`deployment-report.md`) | ✅ Generated with links + validation table |
| No hardcoded localhost / Anvil addresses | ✅ |
| Post-deploy inline validation | ✅ Bytecode, immutables, NORMAL state, pre-migration owner |

### Warnings

| ID | Warning |
|----|---------|
| D-01 | Sepolia validation thinner than `deploy-local-v2.js` (no treasury getter checks, timelock, allocation BPS) |
| D-02 | Non-resumable — mid-deploy failure requires full redeploy |
| D-03 | Treasury env fallback to Hardhat signers if unset (unsafe; throws on Sepolia with single key) |

---

## Ownership Scripts

**Result: PASS**

**Reviewed:** `scripts/ownership/transfer-ownership-v2.js`, `scripts/validation/validate-ownership-v2.js`, `scripts/lib/v2-ownership.js`

| Check | Status |
|-------|--------|
| Guardian target (`EmergencyController` → `guardianMultisig`) | ✅ Step 1 |
| Governance target (`GovernanceV2` → `governanceMultisig`) | ✅ Step 2 |
| Executor ownership (5 modules → `GovernanceExecutorV2`) | ✅ Steps 3–7 |
| Dry-run mode (`DRY_RUN=true` / `--dry-run`) | ✅ Implemented — no on-chain txs |
| Manifest deployed guard | ✅ `manifestIsDeployed()` |
| Signer-as-owner guard | ✅ |
| Skip already-transferred | ✅ |
| Post-migration validation (`OWNERSHIP_PHASE=post`) | ✅ 7 ownership + 6 link checks |
| Pre-migration validation (`OWNERSHIP_PHASE=pre`) | ✅ |

### Dry-run validation

Cannot execute live dry-run without deployed Sepolia manifest — **code path verified by review**. Script exits early with clear error when manifest has null addresses (expected today).

### Warnings

| ID | Warning |
|----|---------|
| O-01 | Transfer script warns on non-sepolia network but allows `hardhat` |
| O-02 | Validator exit code `2` for template manifest (not failure — expected pre-deploy) |
| O-03 | No automated check Guardian Safe ≠ Governance Safe |

---

## Feed Bootstrap

**Result: FAIL**

**Reviewed:** `deployments/sepolia-v2/feeds.manifest.json`, `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`

### Asset coverage

| Asset | Primary + backup documented |
|-------|----------------------------|
| GOLD | ✅ |
| OUSG | ✅ |
| bIB01 | ✅ |
| USDC | ✅ |
| USDS | ✅ |
| PYUSD | ✅ |
| BTC | ✅ |
| ETH | ✅ |
| SILVER | ✅ |
| PLATINUM | ✅ |

**10 assets × 2 feeds = 20 entries** — all present.

### Required fields per entry

| Field | Present |
|-------|---------|
| `asset` | ✅ |
| `provider` / `expectedOracle` | ✅ |
| `role` | ✅ |
| `feedDecimals` | ✅ |
| `heartbeat` | ✅ |
| `aggregator` | ⚠️ All `"TBD"` |
| `adapter` | ⚠️ All `"TBD"` |
| `lastVerifiedBlock` | ⚠️ All `null` |

### Placeholder check

| Check | Result |
|-------|--------|
| No missing placeholders for go-live | **FAIL** — 40 `TBD` fields (aggregator + adapter × 20 feeds) |
| `lastVerifiedBlock` populated | **FAIL** — all `null` (expected pre-validation) |

### Bootstrap sequence (documented)

```
1. Deploy contracts          → npm run deploy:sepolia-v2
2. Deploy adapters           → per feeds.manifest (replace TBD)
3. Register oracle feeds     → registerAssetFeed (deployer, pre-migration)
4. Validate feeds            → getValidatedPrice / getOracleHealth per asset
5. Ownership migration       → npm run ownership:transfer-v2
```

Documented in `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` steps 1–8. ✅

### Blocking gap

`registerAssetFeed` not governance-executable — bootstrap **must** complete at step 3 before step 5 (documented in `ORACLE_BOOTSTRAP_REVIEW.md`).

---

## Cost Estimate

**Result: PASS**

**Deliverable:** `docs/deployment/SEPOLIA_COST_ESTIMATE.md`

| Metric | Value |
|--------|-------|
| Core stack gas (measured) | 9,959,365 |
| Core deploy transactions | 10 |
| Full pipeline estimate | ~24.2M gas (~59 txs) |
| ETH at 2 gwei (full pipeline) | ~0.048 ETH |
| **Recommended deployer buffer** | **0.15 ETH** |
| Conservative buffer | 0.25 ETH |

---

## Go/No-Go Review

**Result: DO NOT DEPLOY**

### Prior step reports reviewed

| Report | Status at time of report | Current state |
|--------|-------------------------|---------------|
| STEP 41 (`SEPOLIA_READINESS_REPORT.md`) | NOT READY | Operational gaps largely **documented** in 41A/42/43 |
| STEP 41A | READY FOR STEP 42 | ✅ Documentation remediated |
| STEP 42 | READY FOR STEP 43 | ✅ Guardian architecture complete |
| STEP 43 | READY FOR STEP 44 | ✅ Governance architecture complete |

### Unresolved blockers (must fix before Sepolia deploy)

| # | Blocker | Owner |
|---|---------|-------|
| 1 | Create and populate `.env` with all required secrets/addresses | Operator |
| 2 | Deploy Guardian Safe on Sepolia | Operator (STEP 44) |
| 3 | Deploy Governance Safe on Sepolia | Operator (STEP 44) |
| 4 | Fund deployer with ≥0.15 ETH Sepolia | Operator |
| 5 | Replace all `TBD` feed addresses with verified Sepolia Chainlink/Pyth sources | Operator |
| 6 | Deploy adapters and register feeds pre-migration | Operator |
| 7 | Execute `npm run deploy:sepolia-v2` | Operator |

### Warnings (non-blocking but important)

| # | Warning |
|---|---------|
| W-01 | `TREASURY_DEVELOPMENT_WALLET` vs `TREASURY_DEV_WALLET` naming — use script canonical name |
| W-02 | RewardsManager admin not governable via executor |
| W-03 | `pauseAssetOracle` not governable — rely on Guardian global pause |
| W-04 | GBIT custody plan requires post-deploy transfers before public announcement |
| W-05 | No Etherscan verify automation script |
| W-06 | No feed registration helper script |
| W-07 | Sepolia deploy script lacks parity validation vs local deploy |
| W-08 | `deployments/local-v2/addresses.json` refreshed by local test run — not Sepolia |

### Resolved since STEP 41

| Item | Resolution |
|------|------------|
| Oracle bootstrap procedure | ✅ `ORACLE_BOOTSTRAP_REVIEW.md` + runbook |
| Deployment sequence | ✅ `SEPOLIA_DEPLOYMENT_SEQUENCE.md` |
| Rollback procedure | ✅ `SEPOLIA_ROLLBACK_PLAN.md` |
| Guardian architecture | ✅ STEP 42 docs |
| Governance architecture | ✅ STEP 43 docs |
| `.env.example` completeness | ✅ STEP 41A |
| Feed manifest template | ✅ 10 assets (TBD addresses remain by design until wiring) |

---

## Final Result

# DO NOT DEPLOY

**Rationale:** Tooling, documentation, tests (264 passing), and architecture plans are **go-ready**. Operator environment and on-chain prerequisites are **not configured**:

- No `.env`
- No Sepolia deployment
- No multisig addresses
- Feed manifest still `TBD`

### Go criteria checklist

| Criterion | Met? |
|-----------|------|
| `.env` fully populated | ❌ |
| Guardian + Governance Safes deployed | ❌ |
| Deployer funded (≥0.15 ETH) | ❌ |
| `feeds.manifest.json` live addresses | ❌ |
| Core stack deployed to Sepolia | ❌ |
| Feeds registered pre-migration | ❌ |
| Scripts + docs + tests ready | ✅ |

### Recommended next steps (STEP 44B+)

1. `cp .env.example .env` — fill all values
2. Deploy Guardian + Governance Safes (3-of-5 each)
3. Research and fill Sepolia feed addresses in manifest
4. `npm run deploy:sepolia-v2`
5. Deploy adapters → register feeds → validate
6. `DRY_RUN=true npm run ownership:transfer-v2`
7. `npm run ownership:transfer-v2`
8. `npm run validate:ownership-v2`

---

*Validation only — no Sepolia deployment, ownership migration, or contract modifications performed.*
