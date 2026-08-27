# Goldbit V2 — Audit Test Evidence

**Version:** 1.0  
**Date:** 2026-06-06  
**Test command:** `npm test`  
**Coverage command:** `npm run coverage`

---

## 1. Unit & Integration Test Summary

| Metric | Value |
|--------|-------|
| Total tests | **264 passing** |
| Failing tests | 0 |
| Test runtime | ~12–23s |
| Framework | Hardhat + Mocha + Chai |
| Solidity version | 0.8.20 |

### Test file inventory

| Suite | File | Focus |
|-------|------|-------|
| Token | `test/GoldbitToken.test.js` | Supply cap, burn, metadata |
| Emergency | `test/EmergencyController.test.js` | State machine, access control |
| Oracle V2 | `test/OracleManagerV2.test.js` | Registration, failover, staleness |
| Adapters | `test/ChainlinkAdapter.test.js`, `test/PythCacheAdapter.test.js` | Normalization, refresh |
| Rules V2 | `test/RulesEngineV2.test.js` | Drawdown, safety exit, recovery |
| Recovery | `test/RecoveryCoordinatorV2.test.js`, `test/RecoveryCoordinatorIntegration.test.js` | 7-day timer, full recovery path |
| Allocation V2 | `test/AllocationEngineV2.test.js` | BPS invariants, rebalance plan |
| Treasury V2 | `test/TreasuryManagerV2.test.js` | Fee splits, pause gating |
| Rewards V2 | `test/RewardsManagerV2.test.js` | Registration, claim, pause |
| Governance V2 | `test/GovernanceV2.test.js`, `test/GovernanceExecutorV2.test.js` | Timelock, executor actions |
| Integration V2 | `test/integration-v2/flow01` – `flow06` | Cross-module flows |
| Adapter integration | `test/ChainlinkAdapterIntegration.test.js`, `test/PythCacheAdapterIntegration.test.js` | Live adapter patterns |

> **Note:** V1 contract tests (`OracleManager`, `Governance`, etc.) remain in the suite for regression but are **out of Sepolia deployment scope**.

---

## 2. Coverage Summary

Generated: 2026-06-06 via `npm run coverage`

### Repository-wide

| Metric | Coverage |
|--------|----------|
| Statements | 79.16% |
| Branches | 54.12% |
| Functions | 86.72% |
| Lines | 72.12% |

### V2 in-scope contracts (auditor focus)

| Contract | % Stmts | % Branch | % Funcs | % Lines |
|----------|---------|----------|---------|---------|
| `GoldbitToken.sol` | **100** | **100** | **100** | **100** |
| `EmergencyController.sol` | **100** | 67.86 | **100** | 88.57 |
| `OracleManagerV2.sol` | **93.51** | 65.09 | **100** | 82.35 |
| `RulesEngineV2.sol` | **95.92** | 65.15 | **100** | 84.62 |
| `RecoveryCoordinatorV2.sol` | **97.22** | 82.35 | **100** | 96.67 |
| `AllocationEngineV2.sol` | **90** | 38.64 | **100** | 80 |
| `TreasuryManagerV2.sol` | **90.74** | 59.62 | 76.47 | 81.82 |
| `RewardsManagerV2.sol` | 72.73 | 53.75 | 94.12 | 62.24 |
| `GovernanceV2.sol` | **95** | 62.86 | **100** | 80.25 |
| `GovernanceExecutorV2.sol` | 68.12 | 48.33 | 85.71 | 67.05 |
| `ChainlinkAdapter.sol` | **90** | 75 | **100** | 82.35 |
| `PythCacheAdapter.sol` | **100** | 84.38 | **100** | 92.31 |

### Out of scope (low/zero coverage — not deployed)

| Contract | % Lines | Note |
|----------|---------|------|
| `AssetVault.sol` | 0% | Not in V2 Sepolia stack |
| V1 contracts | Variable | Legacy; not deployed |

### Coverage artifacts

| File | Path |
|------|------|
| HTML report | `coverage/index.html` |
| JSON summary | `coverage.json` |
| LCOV | `coverage/lcov.info` |

---

## 3. STEP 47 — Protocol Validation (Sepolia)

**Report:** `STEP47_PROTOCOL_VALIDATION_REPORT.md`  
**Snapshot:** `deployments/sepolia-v2/protocol-validation-snapshot.json`  
**Script:** `npm run validate:protocol-sepolia-v2`  
**Block:** 11003725  
**Overall:** PASS (with warnings)

| Category | Result |
|----------|--------|
| Oracle | WARNING (USDC primary stale; failover OK) |
| Rules Engine | PASS |
| Allocation Engine | PASS |
| Treasury | PASS |
| Governance | PASS |
| Emergency | PASS |

### Key validated behaviours

- BTC/ETH/USDC oracle registration and `getValidatedPrice()`
- Pyth backup cache refresh via Hermes
- Stale primary rejection (`STALE_ORACLE_DATA` on USDC)
- BTC sleeve: drawdown → safety exit → recovery monitor
- Allocation 10,000 BPS invariant
- Treasury 0.001 ETH distribution
- Deployer owns all modules; immutable links verified
- Emergency pause cycle → restored NORMAL
- GBIT supply 10,000,000

---

## 4. STEP 48 — End-to-End Validation (Sepolia)

**Report:** `STEP48_END_TO_END_VALIDATION_REPORT.md`  
**Snapshot:** `deployments/sepolia-v2/e2e-validation-snapshot.json`  
**Script:** `npm run validate:e2e-sepolia-v2`  
**Block:** 11004117  
**Overall:** PASS

| Category | Result |
|----------|--------|
| Lifecycle Validation | PASS |
| Recovery Validation | PASS |
| Rewards Validation | PASS |
| Treasury End-to-End Validation | PASS |
| Governance End-to-End Validation | PASS |
| Emergency End-to-End Validation | PASS |
| Protocol Invariant Validation | PASS |

### Key validated behaviours

- ETH sleeve full lifecycle through RECOVERY_MONITOR
- Recovery assessment submission + 7-day timer start
- Volatility threshold rejection (`VolatilityTooHigh`)
- `triggerRecovery` blocked pre-timer
- Rewards: register → fund → claim (0.01 GBIT)
- Treasury: ETH + GBIT fee routing to ops wallet
- Governance: create → approve → timelock check → cancel (no execution)
- Emergency: state preservation across pause cycle
- Supply unchanged; allocation invariant holds

### Live Sepolia SKIPPED (covered locally)

| Flow | Local test evidence |
|------|---------------------|
| RECOVERY RESET → NORMAL (7-day timer) | `RecoveryCoordinatorIntegration.test.js` RC-INT-01 |
| Governance timelock execution (48h) | `test/integration-v2/flow05-governance.test.js` |
| XAU/XAG feeds | Not available on Sepolia |

---

## 5. Protocol Lifecycle Evidence

### Rules sleeve state machine

| Transition | Local tests | Sepolia STEP 48 |
|------------|-------------|-----------------|
| ACTIVE → SAFETY_EXIT | `RulesEngineV2.test.js`, integration flow01 | ✅ ETH sleeve |
| SAFETY_EXIT → RECOVERY_MONITOR | `RulesEngineV2.test.js` | ✅ ETH sleeve |
| RECOVERY_MONITOR → ACTIVE | `RecoveryCoordinatorIntegration.test.js` | ⏳ SKIPPED live (7-day timer) |
| Drawdown detection (7%) | `RulesEngineV2.test.js` | ✅ STEP 47/48 |

### Emergency lifecycle

| Transition | Local tests | Sepolia |
|------------|-------------|---------|
| NORMAL → PAUSED | `EmergencyController.test.js` | ✅ STEP 47/48 |
| PAUSED → INCIDENT_REVIEW | `EmergencyController.test.js` | ✅ STEP 47/48 |
| INCIDENT_REVIEW → NORMAL | `EmergencyController.test.js` | ✅ STEP 47/48 |
| Production paths blocked | `integration-v2/flow06-global-pause.test.js` | ✅ STEP 47/48 |

### Oracle failover

| Scenario | Local tests | Sepolia |
|----------|-------------|---------|
| Primary stale → backup | `OracleManagerV2.test.js` | ✅ STEP 46A/47 |
| Both unavailable revert | `OracleManagerV2.test.js` | Documented |
| Deviation warning | `OracleManagerV2.test.js` | ✅ STEP 47 |

---

## 6. Integration Test Flows (V2)

| Flow | File | Coverage |
|------|------|----------|
| FLOW 1 | `flow01-emergency-oracle-rules.test.js` | Emergency → Oracle → Rules |
| FLOW 2 | `flow02-allocation.test.js` | Allocation engine |
| FLOW 3 | `flow03-treasury.test.js` | Treasury distribution + pause |
| FLOW 4 | `flow04-rewards.test.js` | Rewards claim lifecycle |
| FLOW 5 | `flow05-governance.test.js` | Full proposal + timelock |
| FLOW 6 | `flow06-global-pause.test.js` | Cross-module pause gating |

---

## 7. Validation Scripts (reproducible)

| Script | Command | Purpose |
|--------|---------|---------|
| Protocol validation | `npm run validate:protocol-sepolia-v2` | STEP 47 module checks |
| E2E validation | `npm run validate:e2e-sepolia-v2` | STEP 48 lifecycle |
| Ownership validation | `OWNERSHIP_PHASE=pre npm run validate:ownership-v2` | Pre-migration ownership |
| Token custody | `CUSTODY_PHASE=provision npm run validate:token-custody` | Custody structure |
| Feed registration | `npm run register:feeds-sepolia-v2` | Oracle bootstrap |

---

## 8. Test Evidence Index

| Evidence type | Location |
|---------------|----------|
| STEP 47 report | `STEP47_PROTOCOL_VALIDATION_REPORT.md` |
| STEP 48 report | `STEP48_END_TO_END_VALIDATION_REPORT.md` |
| STEP 49 readiness | `STEP49_PRE_AUDIT_READINESS_REPORT.md` |
| Protocol snapshot | `deployments/sepolia-v2/protocol-validation-snapshot.json` |
| E2E snapshot | `deployments/sepolia-v2/e2e-validation-snapshot.json` |
| Coverage HTML | `coverage/index.html` |

---

*Test evidence package for external audit. No contract modifications.*
