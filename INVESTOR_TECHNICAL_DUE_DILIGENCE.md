# Investor Technical Due Diligence — Goldbit Protocol

**Version:** 1.1  
**Date:** 2026-06-28  
**Classification:** Technical due diligence — factual  
**Basis:** STEP 47–53 validation, audits, deployment manifests  
**Network:** Sepolia testnet (`chainId` 11155111) — **no mainnet**

---

## 1. Executive Technical Summary

Goldbit has a **deployed and validated V2 smart-contract stack** on Sepolia with 284 passing tests, Etherscan-verified core contracts, reproducible validation scripts, and an auditor handoff package. Engineering validation is **complete for testnet scope**.

Goldbit is **not mainnet-ready** and **not audit-complete**. The protocol operates under **Phase 1 founder control**: one software-wallet EOA holds ~100% of GBIT and owns all administrative modules. Token allocation buckets described in project documentation are **not enforced on-chain**.

| Dimension | Assessment |
|-----------|------------|
| Smart-contract engineering | Strong for testnet scope |
| Live testnet validation | PASS (STEP 47/48, 2026-06-28) |
| Etherscan verification | 10/10 core contracts |
| External security audit | Not performed |
| Tokenomics on-chain enforcement | Weak — cap only |
| Operational / custody posture | Weak — pre-mainnet |
| Decentralisation | None (Phase 1) |

---

## 2. What Is Built (Verified)

### On-chain (Sepolia, STEP 53 aligned)

| Capability | Contract(s) | Validated |
|------------|---------------|-----------|
| 10M GBIT fixed supply | `GoldbitToken` | ✅ Cap enforced |
| Global emergency pause | `EmergencyController` + module integration | ✅ STEP 47/48 |
| Dual-oracle failover | `OracleManagerV2` + adapters | ✅ BTC/ETH/USDC Sepolia |
| Drawdown → safety exit → recovery monitor | `RulesEngineV2` | ✅ STEP 47/48 |
| Recovery assessment + 7-day timer | `RecoveryCoordinatorV2` | ✅ Local + partial Sepolia |
| Portfolio allocation BPS targets | `AllocationEngineV2` | ✅ |
| Treasury fee routing (40/25/15/10/10 BPS) | `TreasuryManagerV2` | ✅ STEP 48 |
| Loyalty rewards claim-from-pool | `RewardsManagerV2` (STEP 52) | ✅ STEP 48 post-alignment |
| Rewards accrual caps on balance updates | `RewardsManagerV2` (STEP 52) | ✅ Code + live claim |
| Governance timelock (48h) | `GovernanceV2` | ✅ Local + probe Sepolia |
| Governance executor allowlist | `GovernanceExecutorV2` (STEP 52) | ✅ Includes oracle register + rewards admin |

### Not built / not deployed

| Capability | Status |
|------------|--------|
| Portfolio rebalance **execution** | Plan emission only |
| AssetVault | Not in Sepolia scope |
| On-chain allocation buckets (500K/6M/3.5M) | Documentation only |
| Token-level vesting / transfer locks | None |
| DAO voting / staking | Reserved storage only |
| Active multisig governance | Safes deployed, inactive |
| Mainnet deployment | None |
| Upgradeable proxies | None (immutable redeploy model) |

---

## 3. Contract Inventory (Active Sepolia)

Source: `deployments/sepolia-v2/addresses.json` (2026-06-19 canonical redeploy)

| Contract | Address | Etherscan |
|----------|---------|-----------|
| GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` | Verified |
| EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` | Verified |
| OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` | Verified |
| RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` | Verified |
| RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` | Verified |
| AllocationEngineV2 | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` | Verified |
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` | Verified |
| RewardsManagerV2 | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` | Verified |
| GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` | Verified |
| GovernanceExecutorV2 | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` | Verified |

Deployer: `0x411e9a6fD5347C3705C91B81ef3548406D055218`  
Ownership status: `pending` (founder Phase 1)

---

## 4. Validation Evidence

### Automated testing

| Metric | Value |
|--------|-------|
| Tests passing | 287 |
| Statement coverage (repo) | ~81% |
| V2 core line coverage | 74–97% on primary modules |
| Branch coverage | ~56% (weaker than statements) |

### Live Sepolia validation (post-STEP 53)

| Report | Verdict |
|--------|---------|
| STEP 47 — Protocol | PASS (warnings: oracle USDC stale, GBIT custody concentration) |
| STEP 48 — End-to-end | PASS (7/7 categories) |

Reproducible commands:

```bash
npm run validate:protocol-sepolia-v2
npm run validate:e2e-sepolia-v2
```

### Not validated on live Sepolia

- 48-hour governance timelock **execution** (cancel probe only)
- 7-day recovery **reset to NORMAL** (local time-warp tests cover this)

---

## 5. Tokenomics — On-Chain Truth

Source: `TOKENOMICS_IMPLEMENTATION_AUDIT.md` (updated context: STEP 52 accrual hardening)

| Claim | On-chain status |
|-------|-----------------|
| 10M maximum supply | **Enforced** — `GoldbitToken.MAX_SUPPLY` |
| 500K private allocation | **Not enforced** — policy only |
| 6M ecosystem reserve | **Not enforced** — policy only |
| 3.5M growth reserve | **Not enforced** — policy only |
| 5% annual release (loyalty) | **Partially enforced** — accrual caps on `updateRewardBalance` (STEP 52); not protocol-wide transfer governor |
| Loyalty vesting windows | **Partially enforced** — participant registration/claim |
| Insider transfer restrictions | **None** |

**Deployer GBIT balance (STEP 47):** ~9,999,999.94 / 10,000,000 GBIT — custody transfers (STEP 46B.5) not executed.

---

## 6. Security Posture

### Strengths

- Modular architecture with immutable emergency hub
- No upgradeable proxy attack surface
- Oracle failover and stale-price rejection tested
- Emergency gating consistent across modules (spec v1.0)
- STEP 52 closed documented executor and rewards gaps
- Extensive internal audit documentation (STEP 50/51)

### Weaknesses (material)

| Issue | Severity |
|-------|----------|
| No external audit completed | Critical for launch |
| 100% GBIT + admin in one software-wallet EOA | Critical |
| Allocation buckets off-chain only | High (investor) |
| Custody transfers not executed | High |
| No production monitoring | High |
| Contracts not Etherscan-verified | Medium |
| Inactive Safes if implied as active governance | Medium (disclosure) |

### STEP 52 remediations (completed)

| Gap | Resolution |
|-----|------------|
| No `registerAssetFeed` governance path | `ORACLE_REGISTER_ASSET_V1` deployed Sepolia |
| No rewards admin executor path | Types 9–11 deployed Sepolia |
| `updateRewardBalance` accrual bypass | Accrual caps enforced in contract |

---

## 7. Centralisation & Governance Facts

| Element | Current state |
|---------|---------------|
| EmergencyController owner | Deployer EOA |
| GovernanceV2 owner | Deployer EOA |
| Module owners (oracle, rules, treasury, allocation, rewards) | Deployer EOA |
| GovernanceExecutorV2 | Not Ownable; called by GovernanceV2 only |
| Guardian Safe | `0x5C1D0131...` — deployed, **inactive** |
| Governance Safe | `0x1209C570...` — deployed, **inactive** |
| Governance timelock | 48 hours (on-chain constant) |
| Live governance execution on Sepolia | Not demonstrated (48h wait) |

---

## 8. Key Person & Key Material Risks

| Risk | Description |
|------|-------------|
| Key theft | Software-wallet deployer key controls token and protocol |
| Insider transfer | No on-chain lock preventing deployer GBIT sale |
| Admin abuse | Owner can pause, update oracles, set reward balances (within accrual caps), route treasury |
| Operational single point of failure | No multisig operational control in Phase 1 |
| Oracle dependency | Chainlink + Pyth; testnet feed staleness observed |

---

## 9. Completion Estimates (Technical)

| Track | % complete | Notes |
|-------|------------|-------|
| Testnet smart-contract kernel | ~85% | STEP 52/53 aligned |
| External audit | 0% performed; ~95% prep | STEP 50/51 |
| Tokenomics as documented to investors | ~15–20% | Cap only on-chain |
| Custody / key management | ~10% | Provisioned, not executed |
| Mainnet readiness | ~50–55% | Post STEP 52/53 engineering uplift |
| Full blueprint (execution layer, AssetVault) | ~30–35% | Out of current scope |

---

## 10. Due Diligence Document Index

| Document | Use |
|----------|-----|
| `AUDIT_EXECUTIVE_SUMMARY.md` | Auditor orientation |
| `AUDIT_ARCHITECTURE_PACKAGE.md` | Architecture |
| `AUDIT_THREAT_MODEL.md` | Risks |
| `AUDIT_TOKENOMICS_DISCLOSURE.md` | Token honesty |
| `TOKENOMICS_IMPLEMENTATION_AUDIT.md` | On-chain vs docs |
| `STEP47_PROTOCOL_VALIDATION_REPORT.md` | Protocol test |
| `STEP48_END_TO_END_VALIDATION_REPORT.md` | E2E test |
| `STEP53_DEPLOYMENT_ALIGNMENT_REPORT.md` | Current deployment |
| `PRE_FUNDING_GAP_REGISTER.md` | Pre-funding gates |
| `GOLDBIT_FINAL_STATUS_REVIEW.md` | Candid status |

---

## 11. Investor Questions — Documented Answers

| Question | Answer |
|----------|--------|
| Is the protocol audited? | No. Package prepared; engagement not completed. |
| Is GBIT allocation protected on-chain? | No. Only 10M cap is enforced. |
| Who controls the protocol? | Deployer/founder EOA (Phase 1). |
| Is it decentralised? | No. |
| What stops insider selling? | Nothing on-chain. |
| Does testnet prove mainnet safety? | No. It proves designed behaviour on testnet. |
| What was validated live? | Emergency, rules, oracle failover, treasury, rewards claim, governance create/approve/cancel. |
| What funding is needed before launch? | See `PRE_FUNDING_GAP_REGISTER.md` |

---

*Investor technical due diligence. Factual documentation. Not an offer or investment recommendation.*
