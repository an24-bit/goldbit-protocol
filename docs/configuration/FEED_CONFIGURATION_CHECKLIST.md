# Feed Configuration Checklist — Sepolia

**Manifest:** `deployments/sepolia-v2/feeds.manifest.json`  
**Registration:** `OracleManagerV2.registerAssetFeed()` — **deployer only, before ownership migration**  
**On-chain prices:** Normalized to **18 decimals** via adapters

---

## Configuration Model

Each asset requires **two feeds**:

| Role | Provider | Heartbeat | Purpose |
|------|----------|-----------|---------|
| **primary** | Chainlink | 3600s (1h) | Primary price source via `ChainlinkAdapter` |
| **backup** | Pyth | 60s (1m) | Backup via `PythCacheAdapter` (+ keeper `refresh()`) |

### Per-feed fields to complete

| Field | When to fill | Verification |
|-------|--------------|--------------|
| `aggregator` | Before adapter deploy | Sepolia contract address; `cast code` non-empty |
| `adapter` | After adapter deploy | Deployed adapter address |
| `feedDecimals` | At wiring time | Read `aggregator.decimals()` or Pyth expo — update manifest if ≠ 8 |
| `lastVerifiedBlock` | After feed validation | Block number when checks passed |

### On-chain asset ID

```
assetId = keccak256(abi.encodePacked("SYMBOL"))
# e.g. GOLD, BTC, ETH — exact string from table below
```

---

## Master Checklist

| Asset | Primary CL | Backup Pyth | Registered | Validated |
|-------|------------|-------------|------------|-----------|
| GOLD | ☐ | ☐ | ☐ | ☐ |
| BTC | ☐ | ☐ | ☐ | ☐ |
| ETH | ☐ | ☐ | ☐ | ☐ |
| USDC | ☐ | ☐ | ☐ | ☐ |
| USDS | ☐ | ☐ | ☐ | ☐ |
| PYUSD | ☐ | ☐ | ☐ | ☐ |
| OUSG | ☐ | ☐ | ☐ | ☐ |
| bIB01 | ☐ | ☐ | ☐ | ☐ |
| SILVER | ☐ | ☐ | ☐ | ☐ |
| PLATINUM | ☐ | ☐ | ☐ | ☐ |

---

## Asset Reference

### GOLD

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 (verify) | 8 (verify) |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — XAU/USD Sepolia feed_ | _TBD — Pyth price id_ |
| Adapter | _TBD_ | _TBD_ |
| Notes | May use XAU feed proxy on Sepolia | Requires `refresh()` keeper |

**Verification fields:** `aggregator`, `adapter`, `feedDecimals`, `lastVerifiedBlock`, `getPrimaryPrice`, `getBackupPrice`, `getValidatedPrice`, `primaryHealthy`, `backupHealthy`

---

### BTC

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 | 8 |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — BTC/USD Sepolia_ | _TBD — Pyth BTC/USD id_ |
| Adapter | _TBD_ | _TBD_ |

**Verification fields:** same as GOLD

---

### ETH

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 | 8 |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — ETH/USD Sepolia_ | _TBD — Pyth ETH/USD id_ |
| Adapter | _TBD_ | _TBD_ |

**Verification fields:** same as GOLD

---

### USDC

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 | 8 |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — USDC/USD Sepolia_ | _TBD — Pyth USDC/USD id_ |
| Adapter | _TBD_ | _TBD_ |

**Verification fields:** same as GOLD

---

### USDS

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 (verify — may differ) | 8 (verify) |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — verify Sepolia availability_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |
| Notes | **May not exist on Sepolia Chainlink** — confirm before deploy | |

**Verification fields:** same as GOLD

---

### PYUSD

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 (verify) | 8 (verify) |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — verify Sepolia availability_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |
| Notes | **May not exist on Sepolia** — confirm feed availability | |

**Verification fields:** same as GOLD

---

### OUSG

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 (verify) | 8 (verify) |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — tokenized fund feed if available_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |
| Notes | **Specialty asset** — confirm Sepolia feed exists or use mock for testnet | |

**Verification fields:** same as GOLD

---

### bIB01

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 (verify) | 8 (verify) |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — tokenized fund feed if available_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |
| Notes | **Specialty asset** — confirm Sepolia feed exists | |

**Verification fields:** same as GOLD

---

### SILVER

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 | 8 |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — XAG/USD Sepolia if available_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |

**Verification fields:** same as GOLD

---

### PLATINUM

| Field | Primary (Chainlink) | Backup (Pyth) |
|-------|---------------------|---------------|
| Provider | chainlink | pyth |
| Expected decimals | 8 | 8 |
| Heartbeat | 3600 | 60 |
| Aggregator | _TBD — XPT/USD Sepolia if available_ | _TBD — Pyth id_ |
| Adapter | _TBD_ | _TBD_ |

**Verification fields:** same as GOLD

---

## Bootstrap Sequence

```
1. npm run deploy:sepolia-v2
2. Research Sepolia aggregator + Pyth price ids per asset
3. Update feeds.manifest.json (replace TBD)
4. Deploy ChainlinkAdapter per primary aggregator
5. Deploy PythCacheAdapter per backup price id
6. Call refresh() on each Pyth adapter
7. registerAssetFeed(assetId, primaryAdapter, backupAdapter, heartbeat, ACTIVE)
8. Validate reads (section below)
9. Set lastVerifiedBlock in manifest
10. Ownership migration (only after steps 7–9)
```

---

## Feed Validation Procedure (per asset)

| # | Check | Pass criteria | Done |
|---|-------|---------------|------|
| 1 | `isAssetRegistered(assetId)` | `true` | ☐ |
| 2 | `getPrimaryPrice(assetId)` | positive, no revert | ☐ |
| 3 | `getBackupPrice(assetId)` | positive, no revert | ☐ |
| 4 | `getValidatedPrice(assetId)` | positive, no revert | ☐ |
| 5 | `getOracleHealth(assetId)` | primaryHealthy ∨ backupHealthy | ☐ |
| 6 | Staleness | `block.timestamp ≤ updatedAt + heartbeat` | ☐ |
| 7 | Manifest `lastVerifiedBlock` | set to current block | ☐ |

### Example (cast)

```bash
# After registration
cast call $ORACLE_MANAGER "getValidatedPrice(bytes32)(uint256)" $ASSET_ID --rpc-url $SEPOLIA_RPC_URL
cast call $ORACLE_MANAGER "getOracleHealth(bytes32)" $ASSET_ID --rpc-url $SEPOLIA_RPC_URL
```

---

## Operator Research Tasks

| # | Task | Resource |
|---|------|----------|
| 1 | Chainlink Sepolia feeds | https://docs.chain.link/data-feeds/price-feeds/addresses?page=1&testnetPage=1&network=ethereum&search=Sepolia |
| 2 | Pyth price feed ids | https://pyth.network/developers/price-feed-ids |
| 3 | Pyth Sepolia contract | Pyth docs — Hermes / on-chain cache address for Sepolia |
| 4 | Confirm specialty feeds (OUSG, bIB01, USDS, PYUSD) | May require testnet substitutes or defer asset |

---

## Sign-Off

| Field | Value |
|-------|-------|
| All required assets configured | ☐ |
| All TBD fields replaced | ☐ |
| All feeds validated on-chain | ☐ |
| `lastVerifiedBlock` recorded | ☐ |
| Ready for ownership migration | ☐ |

**Approved by:** _______________ **Date:** _______________

---

## Related Documents

- `deployments/sepolia-v2/feeds.manifest.json`
- `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md`
