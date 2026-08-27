# Goldbit V2 — Audit Deployment Evidence

**Version:** 1.1  
**Date:** 2026-06-28  
**Network:** Sepolia (`chainId` 11155111)  
**Deployed:** 2026-06-19T11:55:59.307Z (canonical full-stack redeploy)  
**Manifest:** `deployments/sepolia-v2/addresses.json`

---

## 1. Deployment Summary

| Field | Value |
|-------|-------|
| Network | Sepolia testnet |
| Chain ID | 11155111 |
| Deployer | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| Ownership status | `pending` (Phase 1 — not migrated) |
| Governance phase | Phase 1 founder control |
| Contracts deployed | 10 core V2 + 6 oracle adapters |
| Etherscan verification | **Complete** — 10/10 core contracts verified (2026-06-28) |
| Validation | STEP 47 **PASS** (warnings) · STEP 48 **PASS** — reports dated 2026-06-28 |
| Verification report | `STEP52_VERIFICATION_REPORT.md` |

---

## 2. Deployed Contract Addresses

| Contract | Address | Bytecode verified |
|----------|---------|-------------------|
| `GoldbitToken` | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` | On-chain ✅ / Etherscan ✅ |
| `EmergencyController` | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` | On-chain ✅ / Etherscan ✅ |
| `OracleManagerV2` | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` | On-chain ✅ / Etherscan ✅ |
| `RulesEngineV2` | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` | On-chain ✅ / Etherscan ✅ |
| `RecoveryCoordinatorV2` | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` | On-chain ✅ / Etherscan ✅ |
| `AllocationEngineV2` | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` | On-chain ✅ / Etherscan ✅ |
| `TreasuryManagerV2` | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` | On-chain ✅ / Etherscan ✅ |
| `RewardsManagerV2` | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` | On-chain ✅ / Etherscan ✅ |
| `GovernanceV2` | `0xB83809386E7277f85e90055AC842405a07C3C4A0` | On-chain ✅ / Etherscan ✅ |
| `GovernanceExecutorV2` | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` | On-chain ✅ / Etherscan ✅ |

---

## 3. Ownership State (Phase 1 — verified STEP 47/48)

| Contract | `owner()` | Expected (pre-migration) |
|----------|-----------|--------------------------|
| `EmergencyController` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `GovernanceV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `OracleManagerV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `RulesEngineV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `AllocationEngineV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `TreasuryManagerV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |
| `RewardsManagerV2` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Deployer ✅ |

### Non-Ownable contracts

| Contract | Control model |
|----------|---------------|
| `GoldbitToken` | Holder-based (deployer holds 100%) |
| `GovernanceExecutorV2` | Invoked only by `GovernanceV2` |
| `RecoveryCoordinatorV2` | Permissionless `submitAssessment`; immutable wiring |

### Future ownership targets (not active)

| Contract | Future owner | Safe address |
|----------|--------------|--------------|
| `EmergencyController` | Guardian Safe | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` |
| `GovernanceV2` | Governance Safe | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` |
| Operational modules | `GovernanceExecutorV2` | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` |

> Protocol Safes are **deployed but inactive** — no independent signers; Phase 2 infrastructure only.

---

## 4. GBIT Token State

| Field | On-chain value |
|-------|----------------|
| `name()` | Goldbit |
| `symbol()` | GBIT |
| `decimals()` | 18 |
| `MAX_SUPPLY()` | 10,000,000 GBIT |
| `totalSupply()` | 10,000,000 GBIT |
| Deployer balance | ~9,999,999.94 GBIT (minor test probe deductions) |
| `RewardsManagerV2` balance | 0 GBIT (post STEP 48 claim) |

---

## 5. Oracle Registrations

**Manifest:** `deployments/sepolia-v2/feeds.manifest.json`  
**OracleManager:** `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66`

### Registered assets

| Asset | Asset ID | Primary adapter | Backup adapter | Heartbeat |
|-------|----------|-----------------|----------------|-----------|
| BTC | `keccak256("BTC")` | `0x177Bf8e443Bb7857642191DbE27Dfa9aeCa9e86A` | `0x1D2A6E7d8b09BDB33e6D10601C15C58D7B4E6652` | 3600s |
| ETH | `keccak256("ETH")` | `0x97ECCDDe83f90546A5B3Ba3D2DfAF15FdA0831d7` | `0x7ffff42EdCA77D7Affa6d49C06AC53460B5bDBA1` | 3600s |
| USDC | `keccak256("USDC")` | `0xA114D72617AB8Bfba5BdA7d1640C30Afd9dB64C9` | `0xbF36EDB8618bE31f04A68Cf2e9d9981825e49865` | 3600s |

### Chainlink aggregators (upstream)

| Asset | Aggregator |
|-------|------------|
| BTC/USD | `0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43` |
| ETH/USD | `0x694AA1769357215DE4FAC081bf1f309aDC325306` |
| USDC/USD | `0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E` |

### Pyth Network

| Field | Value |
|-------|-------|
| Sepolia Pyth contract | `0xDd24F84d36BF92C65F92307595335bdFab5Bbd21` |
| Hermes endpoint | `https://hermes.pyth.network` |
| Deviation threshold | 500 BPS (default) |

### Not registered

| Asset | Reason |
|-------|--------|
| XAU/GOLD | No native Sepolia Chainlink primary |
| XAG/SILVER | No native Sepolia Chainlink primary |

### Testnet oracle note

Sepolia Chainlink primaries may report stale `updatedAt`. Protocol failover to Pyth backup validated in STEP 46A/47/48. Documented as **external testnet condition**, not protocol defect.

---

## 6. Rules Engine Sleeve State (post STEP 48)

| Asset | Sleeve registered | Current state | State name |
|-------|-------------------|---------------|------------|
| BTC | Yes | 2 | RECOVERY_MONITOR |
| ETH | Yes | 2 | RECOVERY_MONITOR |

Recovery confirmation timers started on ETH sleeve during STEP 48 E2E validation.

---

## 7. Treasury Configuration

### Fee routing wallets (from manifest)

| Role | Address | BPS |
|------|---------|-----|
| Operations | `0xf19107Cf6b5f02cfE55Cb4fE7599BdF603043836` | 4,000 (40%) |
| Development | `0x729458679F10d352eb046b18eD7f466Ca4c511D6` | 2,500 (25%) |
| Emergency | `0xFed66f8c5A3E94B661ebCf7C14f12552Aa9FEa70` | 1,500 (15%) |
| Insurance | `0xf8EBe840DE86523ED85e5E916a0CcA62cc5df2Ea` | 1,000 (10%) |
| Growth | `0x6c3d78c1048c649F88e13fb76080Fee085340cbB` | 1,000 (10%) |

> **Note:** Treasury `growthWallet` is a **fee revenue recipient**, not the GBIT Growth Reserve custody bucket. See `AUDIT_TOKENOMICS_DISCLOSURE.md`.

### Treasury contract

| Field | Value |
|-------|-------|
| Address | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| `emergencyController` | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| ETH balance | 0 (post STEP 48 distribution) |

---

## 8. Allocation Engine Configuration

| Sleeve | BPS | % |
|--------|-----|---|
| Gold | 2,500 | 25% |
| Sovereign | 2,500 | 25% |
| USDC | 2,500 | 25% |
| Crypto | 1,500 | 15% |
| Metals | 1,000 | 10% |
| **Total** | **10,000** | **100%** |

`validateAllocationModel()` returns `true` (verified STEP 47/48).

---

## 9. Governance Configuration

| Field | Value |
|-------|-------|
| `timelockDuration` | 172,800s (48 hours) |
| `nextProposalId` | ≥ 2 (STEP 48 probe created proposal 1, cancelled) |
| Emergency state | NORMAL (post STEP 48) |

### GovernanceExecutorV2 wired modules

| Module | Address |
|--------|---------|
| `oracleManager` | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| `allocationEngine` | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` |
| `treasuryManager` | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| `rulesEngine` | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| `rewardsManager` | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` |

---

## 10. Emergency Controller State

| Field | Value (post STEP 48) |
|-------|----------------------|
| `currentEmergencyState` | 0 (NORMAL) |
| `isNormal()` | true |

---

## 11. Custody State (Phase 1)

**Manifest:** `deployments/sepolia-v2/token-custody.json` v1.2  
**Status:** `provisioned` — addresses not finalized

| Bucket | Target amount | On-chain wallet | Funded |
|--------|---------------|-----------------|--------|
| Private allocation | 500,000 GBIT | TBD | ❌ |
| Ecosystem reserve | 6,000,000 GBIT | TBD | ❌ |
| Growth reserve | 3,500,000 GBIT | TBD | ❌ |
| Deployer (bootstrap) | 10,000,000 GBIT | `0x411e9a6f…` | ✅ |

Allocation transfers (STEP 46B.5) **not executed** — deferred per STEP 46B.4B.

---

## 12. Deployment Artifacts

| Artifact | Path |
|----------|------|
| Address manifest | `deployments/sepolia-v2/addresses.json` |
| Feed manifest | `deployments/sepolia-v2/feeds.manifest.json` |
| Custody manifest | `deployments/sepolia-v2/token-custody.json` |
| Deployment report | `deployments/sepolia-v2/deployment-report.md` |
| Feed registry snapshot | `deployments/sepolia-v2/feed-registry-snapshot.json` |
| STEP 45 report | `STEP45_FIRST_DEPLOYMENT_REPORT.md` |

---

## 13. Reproducibility

```bash
# Verify ownership (pre-migration)
OWNERSHIP_PHASE=pre npm run validate:ownership-v2

# Re-run protocol validation
npm run validate:protocol-sepolia-v2

# Re-run E2E validation
npm run validate:e2e-sepolia-v2

# Re-check Etherscan verification status
npm run verify:sepolia-v2
```

Requires: `SEPOLIA_RPC_URL`, `PRIVATE_KEY` in `.env` (deployer key).

---

*Deployment evidence for external audit. No contract modifications.*
