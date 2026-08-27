# Sepolia Deployment Cost Estimate

**Version:** 1.0  
**Date:** 2026-06-04  
**Method:** Hardhat local network deploy gas measurement (`receipt.gasUsed` per contract)  
**Scope:** Core V2 stack only — excludes adapters, feed registration, Safe creation, ownership migration

---

## Core Stack — Contract-by-Contract Gas

Measured on Hardhat with optimizer enabled (200 runs), Solidity 0.8.20.

| # | Contract | Gas (measured) |
|---|----------|----------------|
| 1 | GoldbitToken | 597,793 |
| 2 | EmergencyController | 707,129 |
| 3 | OracleManagerV2 | 1,331,821 |
| 4 | RulesEngineV2 | 1,203,251 |
| 5 | RecoveryCoordinatorV2 | 657,777 |
| 6 | AllocationEngineV2 | 869,139 |
| 7 | TreasuryManagerV2 | 1,037,829 |
| 8 | RewardsManagerV2 | 1,111,942 |
| 9 | GovernanceV2 | 1,358,485 |
| 10 | GovernanceExecutorV2 | 1,084,199 |
| | **Core stack total** | **9,959,365** |

**Core deployment transactions:** 10

---

## Extended Deployment Phases (estimated)

| Phase | Transactions | Est. gas | Notes |
|-------|-------------|----------|-------|
| Core stack deploy | 10 | 9,959,365 | Measured |
| ChainlinkAdapter (×10 assets) | 10 | ~3,500,000 | ~350k each (estimate) |
| PythCacheAdapter (×10 assets) | 10 | ~4,500,000 | ~450k each (estimate) |
| Pyth `refresh()` init (×10) | 10 | ~2,000,000 | ~200k each (estimate) |
| `registerAssetFeed` (×10 assets) | 10 | ~2,500,000 | ~250k each (estimate) |
| Guardian Safe creation | 1 | ~500,000 | Safe proxy deploy |
| Governance Safe creation | 1 | ~500,000 | Safe proxy deploy |
| Ownership migration | 7 | ~700,000 | ~100k per `transferOwnership` |
| Etherscan verify | 0 on-chain | 0 | Off-chain API |
| **Full pipeline estimate** | **~59** | **~24,200,000** | Rounded |

---

## ETH Requirement

Sepolia gas price is variable (typically 0.001–5 gwei; spikes possible).

| Scenario | Gas price | Core stack (9.96M) | Full pipeline (~24.2M) |
|----------|-----------|-------------------|------------------------|
| Low | 1 gwei | 0.010 ETH | 0.024 ETH |
| Typical | 2 gwei | 0.020 ETH | 0.048 ETH |
| Elevated | 5 gwei | 0.050 ETH | 0.121 ETH |
| Spike | 20 gwei | 0.199 ETH | 0.484 ETH |

### Recommended deployer balance

| Buffer level | ETH | Rationale |
|--------------|-----|-----------|
| **Minimum** | 0.05 ETH | Core deploy at ~2 gwei only |
| **Recommended** | **0.15 ETH** | Full pipeline at ~2–5 gwei + retries |
| **Conservative** | 0.25 ETH | Spike tolerance + failed tx retries |

Additional Safe signers need ~0.005 ETH each for signing (not deploy gas).

---

## Cost Risks

| Risk | Impact |
|------|--------|
| Mid-deploy failure + redeploy | 2× core stack gas (~0.02–0.10 ETH) |
| Wrong nonce prediction | Full redeploy required |
| Extra adapter redeploy | +350–450k gas per adapter |
| Ownership partial failure | +100k gas per retry transfer |

---

## Measurement Notes

- Hardhat gas ≠ Sepolia exactly (±10–20% typical).
- Constructor args on Sepolia match local measurement pattern.
- Treasury constructor uses 5 wallet addresses — gas unchanged vs local signers.
- Does not include L1 data costs (Sepolia is L1 testnet).

---

## Related Documents

- `scripts/deploy/deploy-sepolia-v2.js`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`
- `STEP44A_READINESS_REPORT.md`
