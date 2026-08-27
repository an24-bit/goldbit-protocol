# Goldbit V2 — Auditor Handoff Package

**Version:** 1.0  
**Date:** 2026-06-06  
**Repository:** `goldbit-platform`  
**Network:** Sepolia testnet (`chainId` 11155111)  
**Contact model:** Phase 1 founder control — single operational authority

---

## 1. Project Overview

Goldbit is a modular DeFi protocol implementing:

- **GBIT** — fixed-supply ERC20 token (10,000,000 cap)
- **Oracle-driven risk rules** — drawdown detection, safety exit, recovery monitoring
- **Portfolio allocation targets** — BPS-weighted sleeve model
- **Treasury fee routing** — deterministic revenue splits
- **Loyalty rewards** — claim-from-pool semantics
- **Governance** — founder-controlled proposals with 48h timelock and allowlisted executor
- **Emergency controls** — global pause per Goldbit Emergency Integration Specification v1.0

### Current operational phase

| Attribute | Value |
|-----------|-------|
| Phase | Phase 1 — Founder Control |
| Governance committee | None (founder-led) |
| Ownership migration | Not executed (`ownershipStatus: pending`) |
| Custody transfers | Not executed (deployer holds ~100% GBIT) |
| Target network audited | Sepolia (testnet reference deployment) |

### Validation completed before audit

| Step | Result |
|------|--------|
| STEP 47 — Protocol validation | PASS (warnings) |
| STEP 48 — End-to-end validation | PASS |
| STEP 49 — Pre-audit readiness | PASS |
| STEP 50 — Audit package | Complete |
| Unit/integration tests | 264 passing |

---

## 2. Architecture Summary

```text
GoldbitToken (independent — holder-based control)
        │
EmergencyController ◄── immutable emergency hub
        │
        ├── OracleManagerV2 ──► ChainlinkAdapter / PythCacheAdapter
        ├── RulesEngineV2 ◄──► RecoveryCoordinatorV2
        ├── AllocationEngineV2
        ├── TreasuryManagerV2
        ├── RewardsManagerV2 ──► GoldbitToken (rewardToken)
        └── GovernanceV2 ◄──► GovernanceExecutorV2
                                    └── (oracle, allocation, treasury, rules)
```

**Key design properties:**

- No upgradeable proxies — immutable deployments
- OpenZeppelin Contracts 5.0.2 (Ownable, ERC20, SafeERC20, ReentrancyGuard)
- Solidity 0.8.20
- Emergency pause gates production mutators across integrated modules
- Monitoring views remain available during pause

**Full architecture:** `AUDIT_ARCHITECTURE_PACKAGE.md`

---

## 3. Audit Scope

### In scope (primary)

| Path | Description |
|------|-------------|
| `contracts/GoldbitToken.sol` | Fixed-supply ERC20 |
| `contracts/EmergencyController.sol` | Emergency state machine |
| `contracts/OracleManagerV2.sol` | Oracle registration, failover, staleness |
| `contracts/RulesEngineV2.sol` | Sleeve state machine |
| `contracts/RecoveryCoordinatorV2.sol` | Recovery timer and assessment gates |
| `contracts/AllocationEngineV2.sol` | Portfolio BPS targets |
| `contracts/TreasuryManagerV2.sol` | Fee routing |
| `contracts/RewardsManagerV2.sol` | Loyalty rewards |
| `contracts/GovernanceV2.sol` | Proposals and timelock |
| `contracts/GovernanceExecutorV2.sol` | Allowlisted execution |
| `contracts/adapters/ChainlinkAdapter.sol` | Chainlink normalization |
| `contracts/adapters/PythCacheAdapter.sol` | Pyth cache adapter |
| `contracts/interfaces/` | Shared interfaces |

### Out of scope (unless explicitly added)

| Item | Reason |
|------|--------|
| V1 contracts (`OracleManager`, `Governance`, etc.) | Not deployed on Sepolia |
| `AssetVault.sol` | Not in V2 stack |
| Deployment scripts | Operational tooling |
| Validation scripts | Test/ops tooling |
| Off-chain operator processes | Not smart-contract logic |
| Frontend / UI | Not in repository |

### Recommended auditor focus areas

1. Oracle failover, staleness, and deviation logic
2. Emergency pause gating consistency (spec v1.0)
3. Recovery coordinator 7-day timer and flag semantics
4. Governance `actionsHash` binding and executor allowlist
5. Treasury BPS arithmetic and distribution
6. Rewards accounting, reentrancy, and owner discretion surfaces
7. Immutable cross-link integrity
8. Centralization / admin key powers (documentation alignment)

---

## 4. Contract Inventory

### Core protocol (Sepolia)

| Contract | File | Lines (approx.) | Ownable |
|----------|------|-----------------|---------|
| GoldbitToken | `GoldbitToken.sol` | ~40 | No |
| EmergencyController | `EmergencyController.sol` | ~280 | Yes |
| OracleManagerV2 | `OracleManagerV2.sol` | ~470 | Yes |
| RulesEngineV2 | `RulesEngineV2.sol` | ~410 | Yes |
| RecoveryCoordinatorV2 | `RecoveryCoordinatorV2.sol` | ~280 | No |
| AllocationEngineV2 | `AllocationEngineV2.sol` | ~290 | Yes |
| TreasuryManagerV2 | `TreasuryManagerV2.sol` | ~310 | Yes |
| RewardsManagerV2 | `RewardsManagerV2.sol` | ~390 | Yes |
| GovernanceV2 | `GovernanceV2.sol` | ~375 | Yes |
| GovernanceExecutorV2 | `GovernanceExecutorV2.sol` | ~285 | No |

### Adapters (per registered asset)

| Contract | File |
|----------|------|
| ChainlinkAdapter | `adapters/ChainlinkAdapter.sol` |
| PythCacheAdapter | `adapters/PythCacheAdapter.sol` |

### Interfaces

| File |
|------|
| `interfaces/IEmergencyController.sol` |
| `interfaces/IGovernanceExecutorV2.sol` |
| `interfaces/IChainlinkAggregator.sol` |
| `interfaces/IPyth.sol` |

---

## 5. Deployment Inventory

**Manifest:** `deployments/sepolia-v2/addresses.json`  
**Deployed:** 2026-06-05T15:59:31.634Z  
**Deployer:** `0x411e9a6fD5347C3705C91B81ef3548406D055218`

| Contract | Sepolia address |
|----------|-----------------|
| GoldbitToken | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` |
| EmergencyController | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| OracleManagerV2 | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` |
| RulesEngineV2 | `0x003Bb473957F13376a9591632c7006A46a71453d` |
| RecoveryCoordinatorV2 | `0xb6f1dD3108192337C78CEFd623a9572bBCCBdd4a` |
| AllocationEngineV2 | `0x1855705fBFA7241173E843f901FD440ABfC659f3` |
| TreasuryManagerV2 | `0xbc9201c05384b1990A03b54F0d35339510c78a26` |
| RewardsManagerV2 | `0x0a9506121c0A60D275B654Eabc4A6A42c2079dD9` |
| GovernanceV2 | `0x1015774b82cdF31097c0F6465CF508d2075B451F` |
| GovernanceExecutorV2 | `0x045754fCaE43C71eF4eBB19A3AEa4b4C00F44648` |

### Oracle adapters

| Asset | Role | Address |
|-------|------|---------|
| BTC/USD | Primary | `0x177Bf8e443Bb7857642191DbE27Dfa9aeCa9e86A` |
| BTC/USD | Backup | `0x1D2A6E7d8b09BDB33e6D10601C15C58D7B4E6652` |
| ETH/USD | Primary | `0x97ECCDDe83f90546A5B3Ba3D2DfAF15FdA0831d7` |
| ETH/USD | Backup | `0x7ffff42EdCA77D7Affa6d49C06AC53460B5bDBA1` |
| USDC/USD | Primary | `0xA114D72617AB8Bfba5BdA7d1640C30Afd9dB64C9` |
| USDC/USD | Backup | `0xbF36EDB8618bE31f04A68Cf2e9d9981825e49865` |

### Future infrastructure (inactive)

| Item | Address | Status |
|------|---------|--------|
| Guardian Protocol Safe | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` | Deployed, not owner |
| Governance Protocol Safe | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` | Deployed, not owner |

**Full deployment evidence:** `AUDIT_DEPLOYMENT_EVIDENCE.md`

---

## 6. Test Inventory

| Metric | Value |
|--------|-------|
| Total tests | 264 passing |
| Command | `npm test` |
| Coverage command | `npm run coverage` |
| Framework | Hardhat + Mocha + Chai |

### V2 test suites (auditor priority)

| Suite | Path |
|-------|------|
| GoldbitToken | `test/GoldbitToken.test.js` |
| EmergencyController | `test/EmergencyController.test.js` |
| OracleManagerV2 | `test/OracleManagerV2.test.js` |
| RulesEngineV2 | `test/RulesEngineV2.test.js` |
| RecoveryCoordinator | `test/RecoveryCoordinatorV2.test.js`, `test/RecoveryCoordinatorIntegration.test.js` |
| AllocationEngineV2 | `test/AllocationEngineV2.test.js` |
| TreasuryManagerV2 | `test/TreasuryManagerV2.test.js` |
| RewardsManagerV2 | `test/RewardsManagerV2.test.js` |
| GovernanceV2 | `test/GovernanceV2.test.js`, `test/GovernanceExecutorV2.test.js` |
| Integration V2 | `test/integration-v2/flow01` – `flow06` |
| Adapters | `test/ChainlinkAdapter*.test.js`, `test/PythCacheAdapter*.test.js` |

### Sepolia validation scripts

| Script | Command |
|--------|---------|
| Protocol validation | `npm run validate:protocol-sepolia-v2` |
| E2E validation | `npm run validate:e2e-sepolia-v2` |
| Ownership validation | `OWNERSHIP_PHASE=pre npm run validate:ownership-v2` |

### Coverage (V2 core, 2026-06-06)

| Contract | % Lines |
|----------|---------|
| GoldbitToken | 100% |
| EmergencyController | 88.57% |
| OracleManagerV2 | 82.35% |
| RulesEngineV2 | 84.62% |
| RecoveryCoordinatorV2 | 96.67% |
| AllocationEngineV2 | 80% |
| TreasuryManagerV2 | 81.82% |
| RewardsManagerV2 | 62.24% |
| GovernanceV2 | 80.25% |
| GovernanceExecutorV2 | 67.05% |

**Full test evidence:** `AUDIT_TEST_EVIDENCE.md` · Coverage: `coverage/index.html`

---

## 7. Known Limitations

| # | Limitation | Type |
|---|------------|------|
| L-01 | GBIT allocation buckets (500K/6M/3.5M) not enforced on-chain | Tokenomics |
| L-02 | `updateRewardBalance()` bypasses accrual formula | Rewards |
| L-03 | No governance executor path for `registerAssetFeed()` | Governance |
| L-04 | No governance executor path for rewards admin | Governance |
| L-05 | No token transfer pause on `GoldbitToken` | Token |
| L-06 | Portfolio rebalance plan not executed on-chain | Allocation |
| L-07 | XAU/XAG oracles not registered on Sepolia | Oracle |
| L-08 | Recovery RESET → NORMAL not validated live (7-day timer) | Lifecycle |
| L-09 | Governance timelock execution not validated live (48h) | Governance |
| L-10 | Contracts not Etherscan-verified | Operational |
| L-11 | No upgradeable proxy — fixes require redeployment | Architecture |

---

## 8. Known Disclosures (mandatory auditor briefing)

### Phase 1 founder control

The founder/deployer EOA (`0x411e9a6fD5347C3705C91B81ef3548406D055218`):

- Holds ~100% of GBIT supply
- Owns all Ownable protocol modules
- Controls emergency pause
- Uses a **software wallet** (Hardhat-generated key) — not hardware

This is **intentional for Phase 1**, not an undiscovered vulnerability.

### Two allocation concepts (do not conflate)

| Concept | Enforced | Contract |
|---------|----------|----------|
| GBIT supply buckets (500K/6M/3.5M) | ❌ Off-chain policy | — |
| Portfolio sleeve BPS (25/25/25/15/10) | ✅ On-chain | `AllocationEngineV2` |

### Treasury growth wallet ≠ Growth Reserve

Treasury `growthWallet` receives **fee revenue** (10% BPS). It is **not** the 3.5M GBIT Growth Reserve custody bucket.

### Protocol Safes inactive

Gnosis Safes are deployed on Sepolia as **future Phase 2 infrastructure**. No independent signers. Must not be represented as active governance.

### Testnet oracle exception

Sepolia Chainlink primaries may be stale. Protocol failover to Pyth backup is the security property. Documented in STEP 46A.

**Full disclosure:** `AUDIT_TOKENOMICS_DISCLOSURE.md` · **Threat model:** `AUDIT_THREAT_MODEL.md`

---

## 9. Document Index (auditor reading order)

| Order | Document | Purpose |
|-------|----------|---------|
| 1 | `AUDIT_EXECUTIVE_SUMMARY.md` | Start here |
| 2 | `AUDITOR_HANDOFF_PACKAGE.md` | This document |
| 3 | `AUDIT_ARCHITECTURE_PACKAGE.md` | Deep architecture |
| 4 | `AUDIT_THREAT_MODEL.md` | Threat analysis |
| 5 | `AUDIT_DEPLOYMENT_EVIDENCE.md` | On-chain state |
| 6 | `AUDIT_TEST_EVIDENCE.md` | Tests and validation |
| 7 | `AUDIT_TOKENOMICS_DISCLOSURE.md` | Tokenomics limits |
| 8 | `AUDITOR_QA_PREPARATION.md` | Q&A briefing |
| 9 | `STEP47_PROTOCOL_VALIDATION_REPORT.md` | Sepolia module validation |
| 10 | `STEP48_END_TO_END_VALIDATION_REPORT.md` | Sepolia E2E validation |

---

## 10. Repository Setup (auditor)

```bash
git clone <repository-url>
cd goldbit-platform
npm install
npm run compile
npm test
npm run coverage   # optional — generates coverage/index.html
```

Environment variables for Sepolia read-only validation (optional):

- `SEPOLIA_RPC_URL`
- `PRIVATE_KEY` (deployer — read/validation only; not required for `npm test`)

---

*Auditor handoff package. No contract modifications.*
