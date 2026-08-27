# STEP 46A — Oracle Validation Resolution Report

**Generated:** 2026-06-05  
**Network:** Sepolia (chainId 11155111)  
**OracleManagerV2:** `0x63FEE52c18bF3E75194121530bCf5CececF0A677`  
**Scope:** Determine whether STEP 46 `FEED VALIDATION FAILED` verdict reflects a protocol defect or external testnet feed conditions.

---

## Executive Summary

STEP 46 failed because **Sepolia Chainlink primary aggregators return stale `updatedAt` timestamps** that exceed the configured 3600s heartbeat. The protocol detected this correctly, rejected unhealthy primaries, and **failover to Pyth backups succeeded** for all three registered assets.

**No OracleManagerV2 or adapter code defects were identified.**

| Question | Answer |
|----------|--------|
| Is this a protocol defect? | **No** |
| Is this an external testnet feed issue? | **Yes** |
| Does `getValidatedPrice()` work? | **Yes** (via backup failover) |
| Safe to proceed to STEP 47 on testnet? | **Yes, under documented testnet exception** |

---

## Final Verdict

# EXTERNAL TESTNET ISSUE

STEP 46 failure was **not** caused by a protocol defect. It was caused by **external Sepolia Chainlink feed staleness** combined with strict per-feed validation criteria applied at registration time.

---

## 1. Root Cause Analysis

### What STEP 46 reported as failed

| Asset | Failed component | Reported reason |
|-------|------------------|-----------------|
| BTC/USD | Primary (Chainlink) | Feed stale (heartbeat 3600s) |
| ETH/USD | Primary (Chainlink) | Feed stale (heartbeat 3600s) |
| USDC/USD | Primary (Chainlink) | Feed stale (heartbeat 3600s) |
| XAU/USD | Entire asset | No native Sepolia Chainlink aggregator |
| XAG/USD | Entire asset | No native Sepolia Chainlink aggregator |

### Underlying cause

**Primary failures (BTC, ETH, USDC):**  
Chainlink Sepolia aggregator contracts exist, return positive prices, and adapters normalize them correctly. However, upstream `latestRoundData().updatedAt` lags far behind `block.timestamp`:

| Asset | Aggregator | Staleness at probe (block 10996061) |
|-------|------------|-------------------------------------|
| BTC/USD | `0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43` | ~9,048s (> 3600s heartbeat) |
| ETH/USD | `0x694AA1769357215DE4FAC081bf1f309aDC325306` | ~9,036s (> 3600s heartbeat) |
| USDC/USD | `0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E` | ~110,424s (~30.7h) |

This is consistent with known Sepolia testnet behavior: Chainlink data feeds on testnets are staging instances with **no financial incentive to maintain freshness**. Chainlink documentation and community issue trackers note that testnet feed data is regularly outdated.

**Missing assets (XAU, XAG):**  
On-chain bytecode probes returned empty at all candidate Sepolia aggregator addresses. No fabricated addresses were used. `OracleManagerV2.registerAssetFeed()` requires both primary and backup — registration was correctly skipped.

**What did NOT cause the failure:**

- Adapter normalization errors (prices are positive, 18-decimal scaled, timestamps propagated correctly)
- Failover logic failure (backup accepted; `getValidatedPrice()` returns backup price)
- Registration errors (all three crypto assets registered successfully)
- Emergency controller interference (state is `NORMAL`)

---

## 2. OracleManagerV2 Behavior Review

Verified on-chain at block **10996061** for BTC, ETH, and USDC.

### Per-asset behavior matrix

| Check | BTC/USD | ETH/USD | USDC/USD |
|-------|---------|---------|----------|
| Asset registered | ✅ | ✅ | ✅ |
| Primary feed queried (`getPriceData`) | ✅ Returns price | ✅ Returns price | ✅ Returns price |
| Staleness detected (`primaryHealthy`) | ✅ `false` | ✅ `false` | ✅ `false` |
| `getPrimaryPrice()` rejects stale | ✅ `STALE_ORACLE_DATA` | ✅ `STALE_ORACLE_DATA` | ✅ `STALE_ORACLE_DATA` |
| Backup feed queried | ✅ Returns price | ✅ Returns price | ✅ Returns price |
| Backup accepted (`backupHealthy`) | ✅ `true` | ✅ `true` | ✅ `true` |
| `getBackupPrice()` succeeds | ✅ | ✅ | ✅ |
| `getValidatedPrice()` succeeds | ✅ Returns backup price | ✅ Returns backup price | ✅ Returns backup price |
| Deviation flag | `false` (only one healthy) | `false` | `false` |

### Relevant contract logic

Staleness is enforced in `_probeFeed()`:

```422:424:contracts/OracleManagerV2.sol
            if (block.timestamp > updatedAt + heartbeatSeconds) {
                return (price, updatedAt, false);
            }
```

Failover in `getValidatedPrice()`:

```350:366:contracts/OracleManagerV2.sol
        if (!primaryHealthy && !backupHealthy) {
            revert("ALL_ORACLES_UNAVAILABLE");
        }
        // ...
        if (primaryHealthy) {
            return primaryPrice;
        }

        return backupPrice;
```

**Observed Sepolia behavior matches specification exactly:**

1. Primary queried → price returned by adapter, marked unhealthy due to stale upstream timestamp.
2. `getPrimaryPrice()` hard-rejects stale data (`STALE_ORACLE_DATA`).
3. Backup queried → fresh Pyth cache, marked healthy.
4. `getValidatedPrice()` returns backup price without revert.

### Unit test corroboration

| Test | Result | Relevance |
|------|--------|-----------|
| `OracleManager.test.js` — stale feed rejection | ✅ Pass | Confirms `STALE_ORACLE_DATA` on stale primary |
| `OracleManager.test.js` — `ALL_ORACLES_UNAVAILABLE` | ✅ Pass | Confirms revert only when both feeds stale |
| `ChainlinkAdapterIntegration` — heartbeat expiry | ✅ Pass | Confirms `primaryHealthy=false` when stale |
| `ChainlinkAdapterIntegration` — failover | ✅ Pass | Confirms backup used when primary stale |
| `PythCacheAdapterIntegration` — PCA-INT-03 failover | ✅ Pass | Confirms Pyth backup failover path |

**48/48 oracle and adapter tests passing.**

---

## 3. Adapter Review

### ChainlinkAdapter

| Check | Result | Classification |
|-------|--------|----------------|
| Deploys against live Sepolia aggregators | ✅ | — |
| `getPriceData()` returns positive 18-decimal price | ✅ | — |
| `updatedAt` matches Chainlink aggregator timestamp | ✅ | — |
| Does not mask upstream staleness | ✅ By design | — |
| Defect found | ❌ None | — |

`ChainlinkAdapter` intentionally does **not** enforce heartbeat staleness — that responsibility belongs to `OracleManagerV2`. This is documented in the adapter spec and confirmed by integration tests.

### PythCacheAdapter

| Check | Result | Classification |
|-------|--------|----------------|
| Deploys against Sepolia Pyth (`0xDd24F84d36BF92C65F92307595335bdFab5Bbd21`) | ✅ | — |
| Hermes `refresh()` populates cache | ✅ | — |
| `getPriceData()` returns positive 18-decimal price | ✅ | — |
| `publishTime` within heartbeat after refresh | ✅ | — |
| Defect found | ❌ None | — |

Backup adapters for BTC, ETH, and USDC all pass individual feed validation after Hermes refresh.

---

## 4. Failover Review

### Observed failover path (all three registered assets)

```
Chainlink primary (stale upstream)
        ↓
_probeFeed → primaryHealthy = false
        ↓
Pyth backup (fresh cache)
        ↓
_probeFeed → backupHealthy = true
        ↓
getValidatedPrice() → returns backupPrice
```

### Failover metrics at block 10996061

| Asset | Primary price (18 dec) | Backup price (18 dec) | Validated price source |
|-------|------------------------|----------------------|------------------------|
| BTC/USD | 60,614.66 (stale) | 60,989.96 (fresh) | Backup |
| ETH/USD | 1,607.16 (stale) | 1,593.01 (fresh) | Backup |
| USDC/USD | 0.99968 (stale) | 0.999754 (fresh) | Backup |

Primary/backup deviation is within tolerance; no `OracleWarning` emitted (deviation check only runs when **both** feeds are healthy).

**Failover classification: protocol behavior correct; primary unavailability is EXTERNAL.**

---

## 5. Failure Classification

| Failure | Component | Classification | Rationale |
|---------|-----------|----------------|-----------|
| BTC primary stale | Chainlink Sepolia aggregator | **EXTERNAL** | Upstream `updatedAt` lag; adapter and oracle logic correct |
| ETH primary stale | Chainlink Sepolia aggregator | **EXTERNAL** | Same |
| USDC primary stale | Chainlink Sepolia aggregator | **EXTERNAL** | Same; ~30h lag on testnet |
| BTC/ETH/USDC backup | Pyth + PythCacheAdapter | **N/A (passed)** | No failure |
| XAU/USD unavailable | No Sepolia Chainlink feed | **EXTERNAL** | No bytecode at candidate addresses |
| XAG/USD unavailable | No Sepolia Chainlink feed | **EXTERNAL** | No bytecode at candidate addresses |
| XAU/XAG Pyth refresh fail | Pyth adapter bootstrap | **EXTERNAL** | Cannot register without primary; Pyth-only path blocked by design |
| `getValidatedPrice()` | OracleManagerV2 | **N/A (passed)** | No failure |
| Failover logic | OracleManagerV2 | **N/A (passed)** | No failure |

**No failures classified as INTERNAL (protocol defect).**

---

## 6. Production Impact Assessment

| Concern | Testnet (Sepolia) | Production (mainnet) |
|---------|-------------------|----------------------|
| Chainlink primary staleness | Expected — testnet feeds not production-grade | **Low risk** — mainnet Chainlink feeds are actively maintained with financial incentives |
| Pyth backup dependency | Working — requires Hermes `refresh()` keeper | Same pattern on mainnet; keeper ops required in both environments |
| Failover to backup | Verified working | Design intent; production benefit |
| XAU/XAG unavailable on Sepolia | Expected — metal feeds not deployed on Sepolia | **No impact** — mainnet has Chainlink XAU/USD and XAG/USD feeds |
| `getPrimaryPrice()` revert on stale | Correct safety behavior | Correct — prevents consumption of stale primary in strict-read paths |
| `getValidatedPrice()` availability | Available via backup | Production-grade redundancy |

**Production impact: None identified.** The STEP 46 failure mode is specific to Sepolia testnet upstream conditions and does not indicate a mainnet deployment risk.

---

## 7. Recommendation

### Classification outcome

> **STEP 46 FAILURE CAUSED BY EXTERNAL TESTNET FEED STALENESS**

The protocol behaved as designed. Staleness was detected, unsafe primaries were rejected, backups were accepted, and validated prices were served.

### STEP 47 testnet exception

**Recommendation: Proceed to STEP 47 under testnet exception**, subject to the following conditions:

| Condition | Status |
|-----------|--------|
| All three crypto assets registered in `OracleManagerV2` | ✅ Done |
| `getValidatedPrice()` succeeds for BTC, ETH, USDC | ✅ Verified |
| Backup feeds healthy and refreshable via Hermes | ✅ Verified |
| No protocol code changes required before ownership migration | ✅ Confirmed |
| Document testnet caveat in operator runbook | ⚠️ Required |

**Testnet exception caveat (operator acknowledgment):**

1. Sepolia Chainlink primaries are expected to fail staleness checks; this is a **testnet environmental condition**, not a protocol fault.
2. Protocol price reads via `getValidatedPrice()` operate on Pyth backup until Chainlink Sepolia feeds refresh.
3. XAU/USD and XAG/USD remain **unregistered** on Sepolia — defer metal asset testing to mainnet or future testnet feed availability.
4. A Pyth refresh keeper should be scheduled on Sepolia to maintain backup freshness (60s–3600s depending on heartbeat config).

### Actions NOT required

- ❌ OracleManagerV2 contract patch
- ❌ ChainlinkAdapter / PythCacheAdapter patch
- ❌ Rollback of STEP 46 registrations
- ❌ Re-deployment of protocol stack

### Optional follow-up (non-blocking)

- Re-run `npm run register:feeds-sepolia-v2` periodically to refresh Pyth caches and re-check Chainlink primary freshness.
- Add Sepolia testnet exception note to `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` (operator docs).

---

## Appendix — On-Chain Evidence Summary

**Probe block:** 10996061 (`timestamp`: 1780677312)

| Asset | `primaryHealthy` | `backupHealthy` | `getValidatedPrice()` | `getPrimaryPrice()` |
|-------|------------------|-----------------|----------------------|---------------------|
| BTC | `false` | `true` | `60989964944570000000000` ✅ | `STALE_ORACLE_DATA` ✅ |
| ETH | `false` | `true` | `1593011609820000000000` ✅ | `STALE_ORACLE_DATA` ✅ |
| USDC | `false` | `true` | `999754000000000000` ✅ | `STALE_ORACLE_DATA` ✅ |

**Test suite:** 48/48 oracle + adapter tests passing.

---

*STEP 46A complete. No ownership migration performed. Awaiting operator approval for STEP 47.*
