# STEP 44B — Sepolia Configuration Package Report

**Date:** 2026-06-04  
**Scope:** Operator configuration package — no deployment, no migration, no contract changes

---

## Task Summary

| Task | Deliverable | Result |
|------|-------------|--------|
| 1 | Complete `.env` template (script variable names) | **PASS** |
| 2 | `SAFE_SETUP_CHECKLIST.md` | **PASS** |
| 3 | `TREASURY_SETUP.md` | **PASS** |
| 4 | `DEPLOYER_SETUP.md` | **PASS** |
| 5 | `FEED_CONFIGURATION_CHECKLIST.md` | **PASS** |

---

## Task 1 — Environment Template

**PASS**

| Deliverable | Path |
|-------------|------|
| Canonical Sepolia template | `deployments/sepolia-v2/env.template` |
| Root example (synced) | `.env.example` |

### Variables read by scripts (complete list)

| Variable | Required when | Read by |
|----------|---------------|---------|
| `SEPOLIA_RPC_URL` | Deploy + all on-chain scripts | `hardhat.config.js`, `deploy-sepolia-v2.js` |
| `PRIVATE_KEY` | Deploy + migration | `hardhat.config.js`, `deploy-sepolia-v2.js` |
| `TREASURY_OPS_WALLET` | Deploy | `deploy-sepolia-v2.js` |
| `TREASURY_DEV_WALLET` | Deploy | `deploy-sepolia-v2.js` |
| `TREASURY_EMERGENCY_WALLET` | Deploy | `deploy-sepolia-v2.js` |
| `TREASURY_INSURANCE_WALLET` | Deploy | `deploy-sepolia-v2.js` |
| `TREASURY_GROWTH_WALLET` | Deploy | `deploy-sepolia-v2.js` |
| `GUARDIAN_MULTISIG_ADDRESS` | Deploy metadata + migration + validation | `deploy-sepolia-v2.js`, `transfer-ownership-v2.js`, `validate-ownership-v2.js` |
| `GOVERNANCE_MULTISIG_ADDRESS` | Deploy metadata + migration + validation | same |
| `ETHERSCAN_API_KEY` | Verification (recommended) | `hardhat.config.js` |

### Optional overrides

`DRY_RUN`, `MANIFEST_PATH`, `OWNERSHIP_PHASE`, `DEPLOYMENT_NETWORK_KEY`, `REPORT_GAS`

### Operator action

```bash
cp deployments/sepolia-v2/env.template .env
# Fill every REQUIRED field
```

---

## Task 2 — Safe Setup Checklist

**PASS**

**Deliverable:** `docs/configuration/SAFE_SETUP_CHECKLIST.md`

Covers: Guardian Safe, Governance Safe, signer onboarding, 3-of-5 threshold, verification drills, sign-off table.

---

## Task 3 — Treasury Setup

**PASS**

**Deliverable:** `docs/configuration/TREASURY_SETUP.md`

| Variable | BPS | Purpose |
|----------|-----|---------|
| `TREASURY_OPS_WALLET` | 40% | Operations |
| `TREASURY_DEV_WALLET` | 25% | Development |
| `TREASURY_EMERGENCY_WALLET` | 15% | Emergency fund |
| `TREASURY_INSURANCE_WALLET` | 10% | Insurance / reserves |
| `TREASURY_GROWTH_WALLET` | 10% | Growth / marketing |

---

## Task 4 — Deployer Setup

**PASS**

**Deliverable:** `docs/configuration/DEPLOYER_SETUP.md`

Covers: wallet creation, funding (0.15 ETH recommended), RPC setup, 10-step pre-deploy verification, security practices.

---

## Task 5 — Feed Configuration Checklist

**PASS**

**Deliverable:** `docs/configuration/FEED_CONFIGURATION_CHECKLIST.md`

All 10 assets documented: GOLD, BTC, ETH, USDC, USDS, PYUSD, OUSG, bIB01, SILVER, PLATINUM.

Per asset: expected provider, decimals, heartbeat, verification fields, operator research notes for specialty feeds.

---

## Files Created / Modified

| File | Action |
|------|--------|
| `deployments/sepolia-v2/env.template` | Created |
| `.env.example` | Updated — script-canonical names only |
| `docs/configuration/SAFE_SETUP_CHECKLIST.md` | Created |
| `docs/configuration/TREASURY_SETUP.md` | Created |
| `docs/configuration/DEPLOYER_SETUP.md` | Created |
| `docs/configuration/FEED_CONFIGURATION_CHECKLIST.md` | Created |
| `STEP44B_CONFIGURATION_REPORT.md` | Created |

---

## Operator Input Checklist

The configuration **package** is complete. The operator must still provide:

| # | Input | Doc reference |
|---|-------|---------------|
| 1 | `SEPOLIA_RPC_URL` | `env.template` |
| 2 | `PRIVATE_KEY` + fund ≥0.15 ETH | `DEPLOYER_SETUP.md` |
| 3 | Five `TREASURY_*_WALLET` addresses | `TREASURY_SETUP.md` |
| 4 | Guardian Safe address (3-of-5) | `SAFE_SETUP_CHECKLIST.md` |
| 5 | Governance Safe address (3-of-5) | `SAFE_SETUP_CHECKLIST.md` |
| 6 | Sepolia Chainlink aggregator addresses (×10) | `FEED_CONFIGURATION_CHECKLIST.md` |
| 7 | Pyth contract + price ids (×10) | `FEED_CONFIGURATION_CHECKLIST.md` |
| 8 | `ETHERSCAN_API_KEY` (optional) | `env.template` |

---

## Configuration Package vs Deployment Readiness

| Item | Package ready | Operator filled |
|------|---------------|-----------------|
| Env template | ✅ | ❌ |
| Safe procedures | ✅ | ❌ |
| Treasury procedures | ✅ | ❌ |
| Deployer procedures | ✅ | ❌ |
| Feed procedures | ✅ | ❌ |
| `.env` on disk | — | ❌ |
| Safes deployed | — | ❌ |
| Feeds wired | — | ❌ |

---

## Final Status

# OPERATOR INPUT REQUIRED

The Sepolia configuration package is **complete and ready for operator use**. All templates, checklists, and procedures are in place.

**Deployment cannot begin until the operator:**

1. Copies `deployments/sepolia-v2/env.template` → `.env` and fills all required values  
2. Completes `SAFE_SETUP_CHECKLIST.md`  
3. Completes `TREASURY_SETUP.md` and `DEPLOYER_SETUP.md`  
4. Completes `FEED_CONFIGURATION_CHECKLIST.md` (replace all `TBD` in manifest)  
5. Re-runs `STEP44A_READINESS_REPORT.md` go/no-go criteria  

Once operator input is complete → proceed to **first Sepolia deployment** per `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`.

---

*No deployment, ownership migration, or contract modifications performed in STEP 44B.*
