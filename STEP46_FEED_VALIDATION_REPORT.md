# STEP 46 — Feed Validation Report

**Generated:** 2026-06-19T12:03:01.127Z
**Network:** Sepolia (chainId 11155111)
**OracleManagerV2:** `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66`
**Deployer:** `0x411e9a6fD5347C3705C91B81ef3548406D055218`
**Snapshot block:** 11094115

## Scope

- Oracle configuration only
- No ownership migration
- No governance transfer
- No treasury actions

## Per-Feed Results

### BTC/USD — primary

| Field | Value |
|-------|-------|
| Asset | BTC |
| Feed address | `0x177Bf8e443Bb7857642191DbE27Dfa9aeCa9e86A` |
| Decimals | 18 |
| Latest price | 62474.6 (62474600000000000000000 wei) |
| Latest timestamp | 1781867172 |
| Validation result | **PASSED** |

### BTC/USD — backup

| Field | Value |
|-------|-------|
| Asset | BTC |
| Feed address | `0x1D2A6E7d8b09BDB33e6D10601C15C58D7B4E6652` |
| Decimals | 18 |
| Latest price | 62592.38 (62592380000000000000000 wei) |
| Latest timestamp | 1781870444 |
| Validation result | **PASSED** |

#### BTC/USD — OracleManager validation

- Registration tx: `0x83f8ad8e004b2a00a828bc93cf81cf17d15e6b5c4ef8d5cf3391441c8aca53e4`
- Oracle validation: **PASSED**

### ETH/USD — primary

| Field | Value |
|-------|-------|
| Asset | ETH |
| Feed address | `0x97ECCDDe83f90546A5B3Ba3D2DfAF15FdA0831d7` |
| Decimals | 18 |
| Latest price | 1687.36 (1687360000000000000000 wei) |
| Latest timestamp | 1781867904 |
| Validation result | **PASSED** |

### ETH/USD — backup

| Field | Value |
|-------|-------|
| Asset | ETH |
| Feed address | `0x7ffff42EdCA77D7Affa6d49C06AC53460B5bDBA1` |
| Decimals | 18 |
| Latest price | 1690.86465515 (1690864655150000000000 wei) |
| Latest timestamp | 1781870480 |
| Validation result | **PASSED** |

#### ETH/USD — OracleManager validation

- Registration tx: `0xa39e64bb06a61230f5cd4b1ea3f89676d179c232e8c9b023c0ffe770e3750d5e`
- Oracle validation: **PASSED**

### USDC/USD — primary

| Field | Value |
|-------|-------|
| Asset | USDC |
| Feed address | `0xA114D72617AB8Bfba5BdA7d1640C30Afd9dB64C9` |
| Decimals | 18 |
| Latest price | 0.99973204 (999732040000000000 wei) |
| Latest timestamp | 1781861640 |
| Validation result | **FAILED** |
| Errors | Feed stale (heartbeat 3600s) |

### USDC/USD — backup

| Field | Value |
|-------|-------|
| Asset | USDC |
| Feed address | `0xbF36EDB8618bE31f04A68Cf2e9d9981825e49865` |
| Decimals | 18 |
| Latest price | 0.99984996 (999849960000000000 wei) |
| Latest timestamp | 1781870504 |
| Validation result | **PASSED** |

#### USDC/USD — OracleManager validation

- Registration tx: `0x71e5e6e0f935d0b78a8e19a3f23778b48086e74617772ede6a841fcff84eb6c9`
- Oracle validation: **PASSED**

### XAU/USD — primary

| Field | Value |
|-------|-------|
| Asset | GOLD |
| Feed address | UNAVAILABLE |
| Registration | NOT_REGISTERED |
| Reason | Primary Chainlink feed unavailable on Sepolia |

### XAU/USD — backup

| Field | Value |
|-------|-------|
| Asset | GOLD |
| Feed address | UNAVAILABLE |
| Registration | NOT_REGISTERED |
| Reason | Primary Chainlink feed unavailable on Sepolia |

### XAG/USD — primary

| Field | Value |
|-------|-------|
| Asset | SILVER |
| Feed address | UNAVAILABLE |
| Registration | NOT_REGISTERED |
| Reason | Primary Chainlink feed unavailable on Sepolia |

### XAG/USD — backup

| Field | Value |
|-------|-------|
| Asset | SILVER |
| Feed address | UNAVAILABLE |
| Registration | NOT_REGISTERED |
| Reason | Primary Chainlink feed unavailable on Sepolia |

## Summary

| Registered feeds | BTC/USD, ETH/USD, USDC/USD |
| Missing feeds | XAU/USD (Primary Chainlink feed unavailable on Sepolia); XAG/USD (Primary Chainlink feed unavailable on Sepolia) |
| Failed feeds | USDC/USD/primary |

## Final Verdict

**FEED VALIDATION FAILED**

---
*STEP 46 complete. Ownership migration and treasury configuration intentionally not performed.*
