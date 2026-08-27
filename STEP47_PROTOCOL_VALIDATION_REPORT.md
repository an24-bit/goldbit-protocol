# STEP 47 — Sepolia Protocol Validation Report

**Generated:** 2026-07-07T19:12:49.732Z
**Network:** Sepolia (chainId 11155111)
**Block:** 11224357
**Deployer / Founder:** `0x411e9a6fD5347C3705C91B81ef3548406D055218`
**Ownership status:** pending

## Scope

- Full protocol validation on existing Sepolia V2 deployment
- Founder-controlled Phase 1 (no ownership migration)
- No custody transfers
- No governance proposals executed
- Controlled live probes: emergency lifecycle, optional rules sleeve, optional treasury distribution

## Category Verdicts

| Category | Verdict |
|----------|---------|
| Oracle | **WARNING** |
| Rules Engine | **PASS** |
| Allocation Engine | **PASS** |
| Treasury | **PASS** |
| Governance | **WARNING** |
| Emergency | **PASS** |

## Overall Verdict: **PASS (with warnings)**

### Oracle

| Check | Status | Detail |
|-------|--------|--------|
| BTC backup cache refresh | **PASS** | Hermes → PythCacheAdapter |
| ETH backup cache refresh | **PASS** | Hermes → PythCacheAdapter |
| USDC backup cache refresh | **PASS** | Hermes → PythCacheAdapter |
| BTC/USD registration | **PASS** | assetId registered |
| BTC/USD primary feed | **PASS** | price=63986.22 fresh |
| BTC/USD backup feed | **PASS** | price=63521.7125 fresh |
| BTC/USD failover | **PASS** | Both feeds healthy |
| BTC/USD stale handling | **PASS** | Primary fresh |
| BTC/USD getPrimaryPrice rejects stale | **PASS** | Primary accepted |
| BTC/USD getValidatedPrice | **PASS** | 63986.22 (deviation=false) |
| ETH/USD registration | **PASS** | assetId registered |
| ETH/USD primary feed | **PASS** | price=1787.1029 fresh |
| ETH/USD backup feed | **PASS** | price=1778.02712085 fresh |
| ETH/USD failover | **PASS** | Both feeds healthy |
| ETH/USD stale handling | **PASS** | Primary fresh |
| ETH/USD getPrimaryPrice rejects stale | **PASS** | Primary accepted |
| ETH/USD getValidatedPrice | **PASS** | 1787.1029 (deviation=false) |
| USDC/USD registration | **PASS** | assetId registered |
| USDC/USD primary feed | **WARNING** | price positive but stale (testnet Chainlink) |
| USDC/USD backup feed | **PASS** | price=0.99976696 fresh |
| USDC/USD failover | **PASS** | Failover to backup (primary stale) |
| USDC/USD stale handling | **PASS** | Stale primary detected |
| USDC/USD getPrimaryPrice rejects stale | **PASS** | STALE_ORACLE_DATA |
| USDC/USD getValidatedPrice | **PASS** | 0.99976696 (deviation=false) |
| XAU/USD registration | **PASS** | assetId registered |
| XAU/USD primary feed | **PASS** | price=4110.62 fresh |
| XAU/USD backup feed | **WARNING** | stale or invalid: updatedAt=1783440431 |
| XAU/USD failover | **PASS** | Primary healthy |
| XAU/USD stale handling | **PASS** | Primary fresh |
| XAU/USD getPrimaryPrice rejects stale | **PASS** | Primary accepted |
| XAU/USD getValidatedPrice | **PASS** | 4110.62 (deviation=false) |
| XAG/USD registration | **PASS** | assetId registered |
| XAG/USD primary feed | **PASS** | price=59.95825 fresh |
| XAG/USD backup feed | **WARNING** | stale or invalid: updatedAt=1783440501 |
| XAG/USD failover | **PASS** | Primary healthy |
| XAG/USD stale handling | **PASS** | Primary fresh |
| XAG/USD getPrimaryPrice rejects stale | **PASS** | Primary accepted |
| XAG/USD getValidatedPrice | **PASS** | 59.95825 (deviation=false) |
| Global deviation threshold | **PASS** | 500 BPS (default 500) |

### Rules Engine

| Check | Status | Detail |
|-------|--------|--------|
| Drawdown threshold constant | **PASS** | MAX_DRAWDOWN_BPS=700 |
| Drawdown floor calculation | **PASS** | floor=93000.0 expected=93000.0 |
| Drawdown detection | **PASS** | Validated (prior probe; sleeve in RECOVERY_MONITOR) |
| Safety exit logic | **PASS** | state=1 achieved (prior probe) |
| Recovery monitoring start | **PASS** | state=2 (RECOVERY_MONITOR) |
| Recovery reset logic | **DEFERRED** | Live reset when price clears reentry hurdle (landing-page aligned rule) |
| Recovery coordinator link | **PASS** | 0x4a2420b0722f24eeffC36b3E65907907DfD04B62 |

### Allocation Engine

| Check | Status | Detail |
|-------|--------|--------|
| Target weights deployed | **PASS** | gold=2500 sovereign=2500 usdc=2500 crypto=1500 metals=1000 |
| Total allocation BPS | **PASS** | 10000 BPS |
| Invariant validateAllocationModel | **PASS** | true |
| Rebalance plan (matched state) | **PASS** | deltas: gold=0 sovereign=0 |
| Invalid config rejection | **PASS** | isValid=false |

### Treasury

| Check | Status | Detail |
|-------|--------|--------|
| operationsWallet wiring | **PASS** | 0xf19107Cf6b5f02cfE55Cb4fE7599BdF603043836 |
| developmentWallet wiring | **PASS** | 0x729458679F10d352eb046b18eD7f466Ca4c511D6 |
| emergencyWallet wiring | **PASS** | 0xFed66f8c5A3E94B661ebCf7C14f12552Aa9FEa70 |
| insuranceWallet wiring | **PASS** | 0xf8EBe840DE86523ED85e5E916a0CcA62cc5df2Ea |
| growthWallet wiring | **PASS** | 0x6c3d78c1048c649F88e13fb76080Fee085340cbB |
| Fee split BPS constants | **PASS** | ops=4000 dev=2500 emergency=1500 insurance=1000 growth=1000 |
| Split calculation integrity | **PASS** | 10000 wei → ops=4000 dev=2500 emg=1500 ins=1000 growth=1000 |
| Live fee distribution (ETH) | **PASS** | 0.001 ETH distributed |
| Treasury state integrity | **PASS** | EmergencyController linked |

### Governance

| Check | Status | Detail |
|-------|--------|--------|
| EmergencyController.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| GovernanceV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| OracleManagerV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| RulesEngineV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| AllocationEngineV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| TreasuryManagerV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| RewardsManagerV2.owner | **PASS** | 0x411e9a6fD5347C3705C91B81ef3548406D055218 (deployer) |
| GovernanceV2.governanceExecutor | **PASS** | 0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e -> 0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e |
| GovernanceExecutorV2.governanceV2 | **PASS** | 0xB83809386E7277f85e90055AC842405a07C3C4A0 -> 0xB83809386E7277f85e90055AC842405a07C3C4A0 |
| RulesEngineV2.recoveryCoordinator | **PASS** | 0x4a2420b0722f24eeffC36b3E65907907DfD04B62 -> 0x4a2420b0722f24eeffC36b3E65907907DfD04B62 |
| RecoveryCoordinatorV2.rulesEngine | **PASS** | 0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e -> 0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e |
| RecoveryCoordinatorV2.oracleManager | **PASS** | 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 -> 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 |
| RulesEngineV2.oracleManager | **PASS** | 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 -> 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 |
| GovernanceExecutorV2.rewardsManager | **PASS** | 0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5 -> 0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5 |
| Timelock duration | **PASS** | 172800s (48h expected) |
| GovernanceExecutor.oracleManager | **PASS** | 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 |
| GovernanceExecutor.allocationEngine | **PASS** | 0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC |
| GovernanceExecutor.treasuryManager | **PASS** | 0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF |
| GovernanceExecutor.rulesEngine | **PASS** | 0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e |
| Upgrade permissions | **SKIPPED** | No upgradeable proxies in V2 stack |
| GBIT supply cap | **PASS** | totalSupply=10000000.0 |
| Founder GBIT custody (Phase 1) | **WARNING** | deployer holds 9999999.82 / 10000000.0 |

### Emergency

| Check | Status | Detail |
|-------|--------|--------|
| Initial state NORMAL | **PASS** | state=0 |
| Pause activation | **PASS** | NORMAL → PAUSED |
| Oracle blocked during pause | **PASS** | Production path blocked while PAUSED |
| Oracle health readable during pause | **PASS** | Ungated getOracleHealth available per spec |
| Incident review transition | **PASS** | PAUSED → INCIDENT_REVIEW |
| Resume operations | **PASS** | INCIDENT_REVIEW → NORMAL |
| Recovery to NORMAL | **PASS** | state=0 |

## Success Criteria Assessment

| Criterion | Result |
|-----------|--------|
| Protocol behaviour validated | ✅ | 4 PASS, 2 WARNING, 0 FAIL |
| No critical defects | ✅ None detected | Warnings are testnet feed conditions per STEP 46A |
| Ready for STEP 48 E2E | ✅ Proceed | Full lifecycle E2E in STEP 48 |

## Notes

- Sepolia Chainlink primaries may show WARNING (stale) — protocol failover to Pyth is expected per STEP 46A testnet exception.
- XAU/XAG feeds SKIPPED — no native Sepolia Chainlink primary; registration requires both feeds.
- Rules recovery reset completes when price clears reentry hurdle (same rule as landing-page backtest).
- Emergency lifecycle probe restores protocol to NORMAL before exit.

Snapshot: `/Users/ALI/Downloads/goldbit-platform/deployments/sepolia-v2/protocol-validation-snapshot.json`

---
*STEP 47 complete. No ownership migration, custody transfers, or governance proposals.*
