# STEP 45 — First Sepolia Protocol Deployment Report

**Date:** 2026-06-05  
**Network:** Sepolia (`chainId` 11155111)  
**Command:** `npm run deploy:sepolia-v2`  
**Scope:** Protocol stack deployment only — no ownership migration, feeds, or governance actions

---

## Final Verdict

# DEPLOYMENT SUCCESSFUL

All 10 canonical V2 contracts deployed, validated, and recorded in `deployments/sepolia-v2/addresses.json`.

---

## Deployment Summary

| Field | Value |
|-------|-------|
| **Deployer** | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| **Deployed at** | `2026-06-05T15:59:31.634Z` |
| **Duration** | `162 seconds` (~2m 42s) |
| **Total gas used** | `9,959,341` (~9.96 Mgas) |
| **Deployer balance after** | `0.037392714187518045 ETH` |
| **Contracts deployed** | 10 |
| **Adapters deployed** | 0 (not in deploy script — deferred) |
| **Ownership status** | `pending` |

> **Naming note:** On-chain contracts use canonical names (`GoldbitToken`, `EmergencyController`, etc.). User docs may refer to `*V2` aliases; all `*V2` suffixed modules match the expected deployment set.

---

## Deployed Contracts

| Contract | Address | Deployment tx | Block | Gas used |
|----------|---------|---------------|-------|----------|
| GoldbitToken | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` | `0x14e37a50b4d1f66a040bcf0183654edb8f5ee600fce696de596c350345852f2b` | 10995889 | 597,793 |
| EmergencyController | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` | `0xf803044881b4ebd6b6ec09bad503203af2039723b3fd6f346e7e96d4aab6518d` | 10995890 | 707,129 |
| OracleManagerV2 | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` | `0x85cc1ac5cb3aa24ed5ee5803cd30493a34966ad3363dd6313c50ab10960a1ba4` | 10995891 | 1,331,821 |
| RulesEngineV2 | `0x003Bb473957F13376a9591632c7006A46a71453d` | `0x3c4b483df6a1a989b78bc7bf73751be264d406ac9810af8a7fbf240de72dc2ab` | 10995892 | 1,203,251 |
| RecoveryCoordinatorV2 | `0xb6f1dD3108192337C78CEFd623a9572bBCCBdd4a` | `0x8a0f2dd1c24336771b2a599d60cac0b026ec8869f99ccee5d6012fe700322498` | 10995893 | 657,765 |
| AllocationEngineV2 | `0x1855705fBFA7241173E843f901FD440ABfC659f3` | `0x213e7941b1c96c231d5ce42224cec459be7de6ce0a43f4e4342dabf681a57158` | 10995894 | 869,139 |
| TreasuryManagerV2 | `0xbc9201c05384b1990A03b54F0d35339510c78a26` | `0x06ba19ccb9eced81c95827081b663b3c615980616c40088234a63b113cda5eea` | 10995895 | 1,037,841 |
| RewardsManagerV2 | `0x0a9506121c0A60D275B654Eabc4A6A42c2079dD9` | `0x9f91f364dca1ea09f1ec8af695aea78e7720894eb5c6da33c01f044c923e9c49` | 10995896 | 1,111,942 |
| GovernanceV2 | `0x1015774b82cdF31097c0F6465CF508d2075B451F` | `0xa15d08ad70e3191a37006a9139597791abcdb80bb5814407b5e14781f9bf9cb8` | 10995897 | 1,358,473 |
| GovernanceExecutorV2 | `0x045754fCaE43C71eF4eBB19A3AEa4b4C00F44648` | `0xb973efa6d90c3fbc87b6525ff4d89399c5155cc91603da77785852a31dcc4bf4` | 10995898 | 1,084,187 |

---

## Constructor Arguments (Immutable Links)

| Contract | Parameter | Value |
|----------|-----------|-------|
| OracleManagerV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| RulesEngineV2 | `oracleManager` | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` |
| RulesEngineV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| RulesEngineV2 | `recoveryCoordinator` | `0xb6f1dD3108192337C78CEFd623a9572bBCCBdd4a` |
| RecoveryCoordinatorV2 | `rulesEngine` | `0x003Bb473957F13376a9591632c7006A46a71453d` |
| RecoveryCoordinatorV2 | `oracleManager` | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` |
| RecoveryCoordinatorV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| AllocationEngineV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| TreasuryManagerV2 | treasury wallets (5) + `emergencyController` | From `.env` treasury addresses + EC |
| RewardsManagerV2 | `rewardToken` | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` |
| RewardsManagerV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| GovernanceV2 | `emergencyController` | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| GovernanceV2 | `governanceExecutor` | `0x045754fCaE43C71eF4eBB19A3AEa4b4C00F44648` |
| GovernanceExecutorV2 | `governanceV2` | `0x1015774b82cdF31097c0F6465CF508d2075B451F` |
| GovernanceExecutorV2 | `oracleManager` | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` |
| GovernanceExecutorV2 | `allocationEngine` | `0x1855705fBFA7241173E843f901FD440ABfC659f3` |
| GovernanceExecutorV2 | `treasuryManager` | `0xbc9201c05384b1990A03b54F0d35339510c78a26` |
| GovernanceExecutorV2 | `rulesEngine` | `0x003Bb473957F13376a9591632c7006A46a71453d` |

---

## Post-Deploy Validation

| Check | Result |
|-------|--------|
| Every contract has bytecode | ✅ 10/10 PASS |
| Constructor links verified | ✅ PASS |
| `addresses.json` updated | ✅ All addresses populated |
| Deployment tx hashes recorded | ✅ `deployment-txs.json` |
| Ownership migration performed | ✅ **NOT** — `ownershipStatus: pending` |
| All module owners = deployer | ✅ EmergencyController, OracleManager, Governance |
| Feeds registered | ✅ **NOT** — `feeds.manifest.json` still `TBD` |
| Governance actions executed | ✅ **NOT** |
| Post-deploy treasury setter calls | ✅ **NOT** — constructor wiring only |

### Inline validation (from deploy script)

| Check | Status |
|-------|--------|
| GoldbitToken name/symbol | PASS — Goldbit (GBIT) |
| RulesEngineV2.oracleManager() | PASS |
| RulesEngineV2.recoveryCoordinator() | PASS |
| RecoveryCoordinatorV2.rulesEngine() | PASS |
| GovernanceV2.governanceExecutor() | PASS |
| GovernanceExecutorV2.governanceV2() | PASS |
| EmergencyController state | PASS — NORMAL |
| Pre-migration owner is deployer | PASS |

---

## `addresses.json` Status

**Path:** `deployments/sepolia-v2/addresses.json`  
**Status:** ✅ **Fully populated**

| Field | Value |
|-------|-------|
| `deployedAt` | `2026-06-05T15:59:31.634Z` |
| `deployer` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| `ownershipStatus` | `pending` |
| `guardianMultisig` | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` |
| `governanceMultisig` | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` |
| `contracts.*` | All 10 addresses set |

---

## Generated Artifacts

| File | Path |
|------|------|
| Address manifest | `deployments/sepolia-v2/addresses.json` |
| Deployment tx manifest | `deployments/sepolia-v2/deployment-txs.json` |
| Deployment report | `deployments/sepolia-v2/deployment-report.md` |
| Step report | `STEP45_FIRST_DEPLOYMENT_REPORT.md` |

---

## Intentionally Not Performed

Per STEP 45 scope — **stopped after report generation:**

- ❌ Oracle feed registration
- ❌ Adapter deployment
- ❌ Ownership migration (`npm run ownership:transfer-v2`)
- ❌ Ownership validation
- ❌ Governance proposals or executor actions
- ❌ Etherscan verification (`ETHERSCAN_API_KEY` unset)

---

## Operator Approval Required Before Next Steps

1. Review deployed addresses and tx hashes
2. Approve feed registration + adapter deployment
3. Approve ownership migration sequence

**Awaiting operator approval. Do not proceed automatically.**

---

## Related Documents

- `STEP44C_5_DEPLOYMENT_READINESS_REPORT.md`
- `deployments/sepolia-v2/deployment-report.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`

---

*First Sepolia protocol deployment complete. Verdict: **DEPLOYMENT SUCCESSFUL**.*
