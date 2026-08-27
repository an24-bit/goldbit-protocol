# Goldbit V2 — Audit Architecture Package

**Version:** 1.1  
**Date:** 2026-06-28  
**Network:** Sepolia (`chainId` 11155111)  
**Governance phase:** Phase 1 — Founder Control  
**Solidity:** 0.8.20  
**OpenZeppelin:** 5.0.2

---

## 1. System Overview

Goldbit is a modular DeFi protocol stack implementing:

- Fixed-supply ERC20 token (GBIT)
- Oracle-driven risk rules (drawdown, safety exit, recovery)
- Portfolio allocation targets (BPS model)
- Treasury fee routing
- Loyalty rewards (claim-from-pool)
- Founder-controlled governance with timelock and allowlisted executor
- Global emergency pause integration (Specification v1.0)

The **canonical audit scope** is the **V2 stack** deployed on Sepolia (10 core contracts + oracle adapters). V1 contracts and `AssetVault` exist in the repository but are **not deployed** on Sepolia and are **out of audit scope** unless explicitly requested.

---

## 2. Deployed Module Inventory

| Module | Contract | Sepolia address | Ownable |
|--------|----------|-----------------|---------|
| Token | `GoldbitToken` | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` | No |
| Emergency | `EmergencyController` | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` | Yes |
| Oracle | `OracleManagerV2` | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` | Yes |
| Rules | `RulesEngineV2` | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` | Yes |
| Recovery | `RecoveryCoordinatorV2` | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` | No |
| Allocation | `AllocationEngineV2` | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` | Yes |
| Treasury | `TreasuryManagerV2` | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` | Yes |
| Rewards | `RewardsManagerV2` | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` | Yes |
| Governance | `GovernanceV2` | `0xB83809386E7277f85e90055AC842405a07C3C4A0` | Yes |
| Executor | `GovernanceExecutorV2` | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` | No |

### Oracle adapters (per-asset, not in core manifest)

| Asset | Role | Adapter |
|-------|------|---------|
| BTC/USD | Primary (Chainlink) | `0x177Bf8e443Bb7857642191DbE27Dfa9aeCa9e86A` |
| BTC/USD | Backup (Pyth cache) | `0x1D2A6E7d8b09BDB33e6D10601C15C58D7B4E6652` |
| ETH/USD | Primary (Chainlink) | `0x97ECCDDe83f90546A5B3Ba3D2DfAF15FdA0831d7` |
| ETH/USD | Backup (Pyth cache) | `0x7ffff42EdCA77D7Affa6d49C06AC53460B5bDBA1` |
| USDC/USD | Primary (Chainlink) | `0xA114D72617AB8Bfba5BdA7d1640C30Afd9dB64C9` |
| USDC/USD | Backup (Pyth cache) | `0xbF36EDB8618bE31f04A68Cf2e9d9981825e49865` |

---

## 3. Module Relationships

```mermaid
flowchart TB
    EC[EmergencyController]
    GT[GoldbitToken]

    OM[OracleManagerV2]
    RE[RulesEngineV2]
    RC[RecoveryCoordinatorV2]
    AE[AllocationEngineV2]
    TM[TreasuryManagerV2]
    RM[RewardsManagerV2]
    GV[GovernanceV2]
    GE[GovernanceExecutorV2]

    EC --> OM
    EC --> RE
    EC --> AE
    EC --> TM
    EC --> RM
    EC --> GV

    OM --> RE
    RE <--> RC
    OM --> RC

    GV <--> GE
    GE --> OM
    GE --> AE
    GE --> TM
    GE --> RE

    GT -.->|rewardToken| RM
```

### Immutable constructor links

| From | Parameter | To |
|------|-----------|-----|
| `OracleManagerV2` | `emergencyController` | `EmergencyController` |
| `RulesEngineV2` | `oracleManager` | `OracleManagerV2` |
| `RulesEngineV2` | `recoveryCoordinator` | `RecoveryCoordinatorV2` |
| `RulesEngineV2` | `emergencyController` | `EmergencyController` |
| `RecoveryCoordinatorV2` | `rulesEngine` | `RulesEngineV2` |
| `RecoveryCoordinatorV2` | `oracleManager` | `OracleManagerV2` |
| `RecoveryCoordinatorV2` | `emergencyController` | `EmergencyController` |
| `AllocationEngineV2` | `emergencyController` | `EmergencyController` |
| `TreasuryManagerV2` | `emergencyController` | `EmergencyController` |
| `RewardsManagerV2` | `rewardToken` | `GoldbitToken` |
| `RewardsManagerV2` | `emergencyController` | `EmergencyController` |
| `GovernanceV2` | `emergencyController` | `EmergencyController` |
| `GovernanceV2` | `governanceExecutor` | `GovernanceExecutorV2` |
| `GovernanceExecutorV2` | `governanceV2` | `GovernanceV2` |
| `GovernanceExecutorV2` | `oracleManager` | `OracleManagerV2` |
| `GovernanceExecutorV2` | `allocationEngine` | `AllocationEngineV2` |
| `GovernanceExecutorV2` | `treasuryManager` | `TreasuryManagerV2` |
| `GovernanceExecutorV2` | `rulesEngine` | `RulesEngineV2` |

---

## 4. State Machines

### Emergency lifecycle

```text
NORMAL → activatePause → PAUSED → startIncidentReview → INCIDENT_REVIEW → resumeOperations → NORMAL
```

### Rules sleeve lifecycle

```text
ACTIVE → (drawdown) → SAFETY_EXIT → startRecoveryMonitoring → RECOVERY_MONITOR → (recovery) → ACTIVE
```

Recovery path requires `RecoveryCoordinatorV2` assessments + 7-day confirmation timer + `RulesEngineV2.triggerRecovery()`.

### Governance proposal lifecycle (v1 founder phase)

```text
PROPOSED → approveProposal (timelock starts) → APPROVED → executeProposal (after 48h) → EXECUTED
```

`cancelProposal` available from PROPOSED or APPROVED (including during global pause).

---

## 5. Trust Assumptions

| # | Assumption | Phase 1 controller | Post-migration target |
|---|------------|-------------------|----------------------|
| T-1 | Emergency pause used responsibly | Founder/deployer EOA | Guardian Safe (3-of-5) |
| T-2 | Oracle feeds report accurate prices | Chainlink + Pyth | Same; ops maintains freshness |
| T-3 | Recovery assessments reflect true market analytics | Permissionless submitters; on-chain gates | Keeper / analytics service |
| T-4 | Governance owner does not approve malicious actions | Founder EOA | Governance Safe (3-of-5) |
| T-5 | Module owners configure protocol correctly | Founder EOA | GovernanceExecutorV2 |
| T-6 | GBIT holders honour documented allocation policy | 100% deployer EOA | Segregated custody wallets |
| T-7 | Treasury fee wallets are correct and secure | Five configured EOAs | Unchanged addresses |
| T-8 | Rewards pool pre-funded before claims | Owner transfers GBIT | Ecosystem reserve wallet |

---

## 6. External Dependencies

| Dependency | Role | Trust level | Notes |
|------------|------|-------------|-------|
| **Chainlink aggregators** | Primary price feeds | High — industry standard | Sepolia testnet staleness documented |
| **Pyth Network** | Backup oracle source | High | Requires Hermes refresh for cache adapter |
| **OpenZeppelin 5.0.2** | Ownable, ERC20, guards | High — pinned version | No upgradeable proxies |
| **Gnosis Safe** | Future multisig owners | High — canonical deployment | Deployed on Sepolia, inactive Phase 1 |
| **Hermes API** | Pyth price updates | Medium — operational | Off-chain; not smart-contract |

### Pyth Sepolia contract

`0xDd24F84d36BF92C65F92307595335bdFab5Bbd21`

---

## 7. Protocol Boundaries

### In scope (on-chain behaviour)

| Domain | Enforced by |
|--------|-------------|
| 10M GBIT supply cap | `GoldbitToken.MAX_SUPPLY` |
| Oracle staleness + failover | `OracleManagerV2` |
| 7% drawdown threshold | `RulesEngineV2.MAX_DRAWDOWN_BPS` (700) |
| Recovery confirmation timer | `RecoveryCoordinatorV2.RECOVERY_CONFIRMATION_SECONDS` (7 days) |
| Portfolio allocation BPS sum = 10,000 | `AllocationEngineV2` |
| Treasury fee splits (40/25/15/10/10) | `TreasuryManagerV2` constants |
| Emergency pause gating | All integrated modules per spec v1.0 |
| Governance timelock (48h default) | `GovernanceV2` |
| Allowlisted executor actions | `GovernanceExecutorV2` action types |

### Out of scope (not on-chain)

| Domain | Status |
|--------|--------|
| GBIT allocation buckets (500K / 6M / 3.5M) | Documented only — custody policy |
| Portfolio trade execution / rebalancing | Planning only (`generateRebalancePlan`) |
| AssetVault custody | Not deployed |
| DAO voting / token governance | Reserved storage slots only |
| Upgradeable proxy pattern | Not used |
| Token transfer pause | Not implemented |
| On-chain vesting for private allocation | Not implemented |

---

## 8. Emergency Integration (Specification v1.0)

All integrated modules gate **production mutators** when `EmergencyController` is not `NORMAL`:

| Module | Blocked during pause | Available during pause |
|--------|---------------------|------------------------|
| `OracleManagerV2` | `getValidatedPrice`, feed updates | `getOracleHealth`, `getPrimaryPrice` views |
| `RulesEngineV2` | `triggerSafetyExit`, `triggerRecovery` | `getSleeveRecord`, `checkRecoveryConditions` |
| `TreasuryManagerV2` | `distributeFees`, wallet updates | `receive()`, BPS getters |
| `RewardsManagerV2` | `registerParticipant`, `claimRewards` | `getRewardBalance`, `calculateRewards` |
| `GovernanceV2` | create/approve/execute | `cancelProposal`, proposal views |
| `AllocationEngineV2` | `updateAllocation`, `generateRebalancePlan` | Target allocation reads |

`EmergencyController.cancelProposal` is **not** gated — incident response can cancel pending governance during pause.

---

## 9. Access Control Summary (Phase 1)

| Contract | `owner()` | Key privileged functions |
|----------|-----------|-------------------------|
| `EmergencyController` | Deployer | `activatePause`, `startIncidentReview`, `resumeOperations` |
| `OracleManagerV2` | Deployer | `registerAssetFeed`, feed updates, heartbeat/deviation |
| `RulesEngineV2` | Deployer | `registerAsset` |
| `AllocationEngineV2` | Deployer | `updateAllocation` |
| `TreasuryManagerV2` | Deployer | `set*Wallet`, `distributeFees` |
| `RewardsManagerV2` | Deployer | `registerParticipant`, `updateRewardBalance`, `expireParticipant` |
| `GovernanceV2` | Deployer | Proposal lifecycle, `setTimelockDuration` |
| `RecoveryCoordinatorV2` | — | `submitAssessment` (permissionless) |
| `GovernanceExecutorV2` | — | `executeProposalActions` (GovernanceV2 only) |
| `GoldbitToken` | — | Holder `transfer` / `burn` |

---

## 10. Repository Layout (auditor reference)

| Path | Contents |
|------|----------|
| `contracts/*V2.sol` | In-scope protocol contracts |
| `contracts/adapters/` | `ChainlinkAdapter`, `PythCacheAdapter` |
| `contracts/interfaces/` | Shared interfaces |
| `test/` | 264 passing tests |
| `deployments/sepolia-v2/` | Addresses, feeds, custody manifests |
| `docs/governance/` | Authority, custody, multisig documentation |
| `docs/runbooks/` | Operational procedures |

---

## 11. Related Documents

- `AUDIT_THREAT_MODEL.md`
- `AUDIT_DEPLOYMENT_EVIDENCE.md`
- `AUDIT_TOKENOMICS_DISCLOSURE.md`
- `deployments/sepolia-v2/addresses.json`

---

*Architecture package for external audit. No contract modifications.*
