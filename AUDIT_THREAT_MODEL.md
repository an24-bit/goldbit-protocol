# Goldbit V2 — Audit Threat Model

**Version:** 1.0  
**Date:** 2026-06-06  
**Scope:** Sepolia V2 deployment — Phase 1 founder control  
**Classification:** CRITICAL / HIGH / MEDIUM / LOW

---

## 1. Threat Model Overview

This document identifies attack surfaces and threat scenarios for the Goldbit V2 smart-contract stack. Severity reflects **combined likelihood and impact** in the Phase 1 deployment context. Mainnet promotion may elevate several CRITICAL items if mitigations are not implemented.

### Assets at risk

| Asset | Location | Value |
|-------|----------|-------|
| GBIT supply (10M) | `GoldbitToken` — deployer EOA | Full supply |
| Treasury fee revenue | `TreasuryManagerV2` + routing wallets | ETH / ERC20 |
| Rewards pool | `RewardsManagerV2` balance | GBIT (when funded) |
| Protocol configuration | Ownable modules | Oracle feeds, allocation, wallets |
| Protocol liveness | Emergency state | Operational continuity |
| Reputation | Off-chain | Investor / user trust |

---

## 2. Attack Surface Map

```text
                    ┌─────────────────────────────────────┐
                    │         External Actors              │
                    │  Users · Keepers · Oracle providers  │
                    └──────────────┬──────────────────────┘
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         ▼                         ▼                         ▼
   ┌───────────┐           ┌─────────────┐           ┌─────────────┐
   │  Oracles  │           │  Recovery   │           │  Rewards    │
   │  Manager  │           │ Coordinator │           │  Claims     │
   └─────┬─────┘           └──────┬──────┘           └──────┬──────┘
         │                        │                         │
         └────────────┬───────────┴───────────┬─────────────┘
                      ▼                       ▼
              ┌──────────────┐         ┌──────────────┐
              │ Rules Engine │         │  Treasury    │
              └──────┬───────┘         └──────┬───────┘
                     │                        │
                     └──────────┬─────────────┘
                                ▼
                    ┌───────────────────────┐
                    │  Emergency Controller  │
                    │  Governance + Executor │
                    └───────────┬───────────┘
                                ▼
                    ┌───────────────────────┐
                    │   Admin / Owner Keys    │  ◄── CRITICAL surface
                    │   GBIT Holder Keys      │
                    └───────────────────────┘
```

---

## 3. Oracle Risks

| ID | Threat | Severity | Description | Mitigations |
|----|--------|----------|-------------|-------------|
| O-01 | Stale primary feed acceptance | **HIGH** | Chainlink testnet feeds may report stale `updatedAt`; protocol rejects stale primaries | Staleness check in `_probeFeed`; failover to backup |
| O-02 | Both feeds unavailable | **CRITICAL** | `ALL_ORACLES_UNAVAILABLE` halts `getValidatedPrice` | Dual-provider architecture; ops monitoring |
| O-03 | Backup cache not refreshed | **HIGH** | Pyth cache adapter stale if Hermes not called | Operational refresh; STEP 47/48 validated |
| O-04 | Primary/backup deviation | **MEDIUM** | Large price divergence when both healthy | 500 BPS threshold; `OracleWarning` event |
| O-05 | Malicious adapter deployment | **HIGH** | Owner registers fraudulent adapter address | `onlyOwner` on `registerAssetFeed`; governance path post-migration |
| O-06 | Oracle manipulation (flash) | **MEDIUM** | Single-block price spike affecting drawdown | Staleness + heartbeat; recovery requires 7-day timer |
| O-07 | Recovery blocked by unhealthy primary | **MEDIUM** | `PrimaryOracleUnhealthy` reverts assessment | By design — forces healthy oracle for recovery |
| O-08 | Missing XAU/XAG feeds | **LOW** | Metals assets not registered on Sepolia | No native Chainlink on testnet; mainnet planning |

---

## 4. Treasury Risks

| ID | Threat | Severity | Description | Mitigations |
|----|--------|----------|-------------|-------------|
| TR-01 | Owner redirects fee wallets | **CRITICAL** | `set*Wallet` changes routing destinations | Phase 1: deployer trust; Phase 2: governance timelock |
| TR-02 | Fee distribution during incident | **HIGH** | Distributing fees while protocol impaired | `whenOperationsActive` blocks `distributeFees` during pause |
| TR-03 | Incorrect BPS arithmetic | **LOW** | Rounding leaves dust in contract | Growth wallet receives remainder; tested |
| TR-04 | Native transfer failure | **LOW** | `call{value}` fails to recipient | `NativeTransferFailed` revert |
| TR-05 | ERC20 non-standard token | **MEDIUM** | Fee token with transfer hooks | `SafeERC20` used |
| TR-06 | Treasury wallet compromise | **HIGH** | External wallet key theft | Off-chain key management; separate wallets per bucket |

---

## 5. Governance Risks

| ID | Threat | Severity | Description | Mitigations |
|----|--------|----------|-------------|-------------|
| G-01 | Single owner captures all governance | **CRITICAL** | Founder EOA owns `GovernanceV2` | Phase 1 disclosed; multisig migration planned |
| G-02 | Malicious proposal execution | **CRITICAL** | Owner approves + executes harmful actions | 48h timelock; `actionsHash` binding |
| G-03 | Actions hash mismatch at execute | **HIGH** | Different `actions[]` at execute vs approve | `ActionsHashMismatch` revert |
| G-04 | Execute before timelock | **MEDIUM** | Premature execution attempt | `TimelockNotExpired` revert; STEP 48 validated |
| G-05 | Executor allowlist bypass | **HIGH** | Unknown action type execution | Action type enum in `GovernanceExecutorV2` |
| G-06 | No oracle registration via governance | **HIGH** | Post-migration feed bootstrap gap | Pre-migration registration required; documented |
| G-07 | No rewards admin via governance | **HIGH** | `RewardsManagerV2` admin not in executor | Owner discretion Phase 1; audit scope item |
| G-08 | Protocol Safe misrepresentation | **HIGH** | Inactive Safes appear as active governance | LEGACY banners; Phase 1 disclosure |
| G-09 | Governance during pause | **MEDIUM** | Creating proposals during emergency | `ProtocolOperationsPaused` on gated functions |
| G-10 | Cancel during pause blocked | **LOW** | Unable to cancel malicious proposal | `cancelProposal` ungated — available during pause |

---

## 6. Custody Risks

| ID | Threat | Severity | Description | Mitigations |
|----|--------|----------|-------------|-------------|
| C-01 | 100% GBIT in single software wallet | **CRITICAL** | Deployer holds entire supply | STEP 46B.5 transfers planned; hardware wallets |
| C-02 | No on-chain bucket enforcement | **HIGH** | 500K/6M/3.5M not contract-enforced | Allocation register; auditor disclosure |
| C-03 | Deployer key compromise | **CRITICAL** | Single key = full token + admin control | Key segregation; hardware migration |
| C-04 | Treasury growth wallet vs Growth Reserve confusion | **MEDIUM** | Naming collision risk | Documented separation in custody docs |
| C-05 | Custody addresses not finalized | **HIGH** | TBD placeholders in `token-custody.json` | STEP 46B.5 pending |
| C-06 | Unauthorized GBIT transfer by holder | **HIGH** | Any holder can transfer freely | ERC20 standard; no pause — holder trust |
| C-07 | Supply burn by holder | **MEDIUM** | `ERC20Burnable` reduces supply | Irreversible; holder discretion |

---

## 7. Operational Risks

| ID | Threat | Severity | Description | Mitigations |
|----|--------|----------|-------------|-------------|
| OP-01 | Deployer software key exposure | **CRITICAL** | Hardhat-generated key in `.env` | Hardware wallet migration |
| OP-02 | No automated monitoring | **HIGH** | Delayed incident detection | Pre-mainnet monitoring plan required |
| OP-03 | Pyth Hermes API outage | **MEDIUM** | Backup feeds stale | Retry procedures; alerts |
| OP-04 | Unverified contracts on Etherscan | **MEDIUM** | Auditor/user cannot easily verify source | Etherscan verification recommended |
| OP-05 | Mid-deploy failure | **MEDIUM** | Nonce prediction requires clean deploy | Validation scripts; redeploy runbook |
| OP-06 | Sleeve stuck in RECOVERY_MONITOR | **LOW** | Failure to complete recovery path | 7-day timer + coordinator path tested locally |
| OP-07 | Sepolia testnet unreliability | **LOW** | Non-production environment | Documented testnet exceptions |

---

## 8. Module-Specific Threats

### RulesEngineV2

| ID | Threat | Severity | Notes |
|----|--------|----------|-------|
| R-01 | False drawdown trigger | **MEDIUM** | Oracle price dip triggers safety exit | 7% threshold; validated STEP 48 |
| R-02 | Recovery without conditions | **HIGH** | `triggerRecovery` without flags | `RecoveryConditionsNotMet` revert |
| R-03 | Unauthorized recovery flag update | **HIGH** | Non-coordinator updates flags | `UnauthorizedRecoveryCoordinator` |

### RecoveryCoordinatorV2

| ID | Threat | Severity | Notes |
|----|--------|----------|-------|
| RC-01 | Griefing via bad assessments | **LOW** | Failed submissions cost gas only | No fund movement |
| RC-02 | Timer reset via failing layers | **MEDIUM** | EMA/volatility failure resets 7-day timer | By design |
| RC-03 | Stale assessment submission | **LOW** | `StaleAssessment` after 1 hour | `MAX_ASSESSMENT_AGE_SECONDS` |
| RC-04 | Price tolerance manipulation | **MEDIUM** | Submitted price diverges from on-chain | 50 BPS tolerance check |

### RewardsManagerV2

| ID | Threat | Severity | Notes |
|----|--------|----------|-------|
| RW-01 | Owner sets arbitrary reward balance | **HIGH** | `updateRewardBalance` bypasses accrual | Owner trust; disclosed |
| RW-02 | Claim without pool funds | **LOW** | `InsufficientRewardFunds` revert | STEP 48 validated |
| RW-03 | Double claim | **LOW** | `RewardAlreadyClaimed` after first claim | Status transition enforced |
| RW-04 | Claim during pause | **MEDIUM** | `ProtocolOperationsPaused` | Tested |

### AllocationEngineV2

| ID | Threat | Severity | Notes |
|----|--------|----------|-------|
| A-01 | Invalid allocation config | **LOW** | Zero BPS or sum ≠ 10,000 | Validation reverts |
| A-02 | Allocation change during crisis | **MEDIUM** | Owner changes targets during volatility | Emergency gating |

---

## 9. Severity Summary

| Severity | Count | Representative threats |
|----------|-------|------------------------|
| **CRITICAL** | 6 | C-01, C-03, G-01, G-02, O-02, OP-01 |
| **HIGH** | 18 | Oracle failover ops, governance gaps, custody policy, treasury owner power |
| **MEDIUM** | 14 | Deviation, recovery gates, naming confusion, monitoring |
| **LOW** | 8 | Rounding, griefing, testnet limitations |

---

## 10. Phase 1 Accepted Risks (disclosed to auditors)

The following CRITICAL/HIGH items are **known and accepted** for Phase 1 founder-led operation:

1. Single deployer/founder controls 100% GBIT and all `onlyOwner` functions
2. Software wallet (not hardware) for deployer key
3. No on-chain allocation bucket enforcement
4. Protocol Safes deployed but not operational
5. Ownership migration deferred to Phase 2

These are **operational/governance centralization risks**, not undiscovered protocol logic defects. STEP 47/48 validated on-chain behaviour under this trust model.

---

## 11. Recommended Auditor Focus Areas

1. Oracle failover and staleness logic (`OracleManagerV2._probeFeed`, `getValidatedPrice`)
2. Emergency pause gating consistency across all modules
3. Recovery coordinator timer and flag semantics
4. Governance `actionsHash` binding and executor allowlist completeness
5. Treasury BPS distribution correctness
6. Rewards claim accounting and reentrancy surfaces
7. Immutable cross-link integrity (constructor wiring)
8. Centralization assumptions and admin key powers (documentation review)

---

*Threat model for external audit. No contract modifications.*
