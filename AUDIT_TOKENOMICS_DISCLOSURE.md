# Goldbit V2 — Audit Tokenomics Disclosure

**Version:** 1.1  
**Date:** 2026-06-28  
**Token:** GBIT (`0xB5c0C3fEDe60647A14faD81E9e005268409C742a`)  
**Model:** Option A+ (supply cap on-chain; allocation buckets operational only)

---

## 1. Executive Disclosure

Goldbit tokenomics comprise **two distinct layers** that auditors must not conflate:

| Layer | What it controls | On-chain enforcement |
|-------|------------------|----------------------|
| **Supply allocation** | Who holds the 10M GBIT (500K / 6M / 3.5M buckets) | ❌ **Not enforced** — custody policy |
| **Portfolio allocation** | Asset sleeve weight targets (gold/sovereign/usdc/crypto/metals BPS) | ✅ `AllocationEngineV2` |

This disclosure document describes both layers and explicitly states what smart contracts **do** and **do not** guarantee.

---

## 2. Fixed Supply — 10,000,000 GBIT

**Classification: FULLY IMPLEMENTED**

```solidity
// GoldbitToken.sol
uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;
constructor() ERC20("Goldbit", "GBIT") {
    _mint(msg.sender, MAX_SUPPLY);
}
```

| Property | Enforced | Mechanism |
|----------|----------|-----------|
| Hard cap 10M | ✅ | `MAX_SUPPLY` constant |
| Single mint at deploy | ✅ | Constructor only |
| Additional minting | ❌ Impossible | No `mint()` function |
| Supply reduction | ✅ Optional | `ERC20Burnable` — any holder |
| Transfer pause | ❌ | Not implemented |

### Sepolia verification

| Field | Value |
|-------|-------|
| `totalSupply()` | 10,000,000 GBIT |
| `MAX_SUPPLY()` | 10,000,000 GBIT |
| Holder | Deployer EOA (~100%) |

---

## 3. Founder-Control Phase 1

**Classification: OPERATIONAL MODEL — DISCLOSED**

| Attribute | Current state |
|-----------|---------------|
| Governance phase | Phase 1 founder control |
| Operational authority | Single founder/deployer EOA |
| GBIT custody | 100% deployer (pre-allocation transfers) |
| Module admin | Deployer owns all Ownable contracts |
| Protocol Safes | Deployed, **inactive** (no independent signers) |
| Ownership migration | `pending` — deferred to Phase 2 |
| Multisig governance committee | Does not exist |

### Founder powers (pre-migration)

| Power | Contract | Risk level |
|-------|----------|------------|
| Transfer entire GBIT supply | `GoldbitToken` (as holder) | CRITICAL |
| Pause protocol | `EmergencyController` | CRITICAL |
| Register oracle feeds | `OracleManagerV2` | HIGH |
| Register asset sleeves | `RulesEngineV2` | HIGH |
| Change portfolio allocation | `AllocationEngineV2` | HIGH |
| Redirect treasury wallets | `TreasuryManagerV2` | HIGH |
| Set arbitrary reward balances | `RewardsManagerV2` | HIGH |
| Create/approve/execute governance | `GovernanceV2` | HIGH |

> Phase 1 centralization is **by design** for founder-led testnet operation. Not a smart-contract defect. Must be disclosed to investors and addressed before mainnet.

---

## 4. Allocation Model — 500K / 6M / 3.5M

**Classification: DOCUMENTED ONLY — NOT ON-CHAIN ENFORCED**

| Bucket | Amount | % of 10M | On-chain enforcement |
|--------|--------|----------|----------------------|
| Private allocation | 500,000 GBIT | 5% | ❌ None |
| Ecosystem reserve | 6,000,000 GBIT | 60% | ❌ None |
| Growth reserve | 3,500,000 GBIT | 35% | ❌ None |
| **Total** | **10,000,000 GBIT** | **100%** | ✅ Sum documented |

### Invariant (off-chain)

```
500,000 + 6,000,000 + 3,500,000 = 10,000,000
```

Validated in `deployments/sepolia-v2/token-custody.json` → `allocationInvariant.validated: true`

### Custody architecture (Phase 1)

| Wallet | Status | Controller |
|--------|--------|------------|
| Private Allocation Wallet | `PRIVATE_ALLOCATION_WALLET_TBD` | Founder |
| Ecosystem Reserve Wallet | `ECOSYSTEM_RESERVE_WALLET_TBD` | Founder |
| Growth Reserve Wallet | `GROWTH_RESERVE_WALLET_TBD` | Founder |
| Deployer (bootstrap) | `0x411e9a6fD5347C3705C91B81ef3548406D055218` | Founder |

**STEP 46B.5 allocation transfers:** Not executed. Deferred to pre-audit/pre-mainnet per `STEP46B4B_DEFERRAL_REVIEW.md`.

### What auditors should know

- No `EcosystemReserve` contract exists
- No vesting contracts for private allocation
- No on-chain cap preventing deployer from transferring entire supply
- Bucket segregation is **operator discipline** + documentation, not protocol logic

---

## 5. Portfolio Allocation (AllocationEngineV2)

**Classification: ON-CHAIN ENFORCED (portfolio targets, not GBIT buckets)**

| Sleeve | Default BPS | % |
|--------|-------------|---|
| Gold | 2,500 | 25% |
| Sovereign | 2,500 | 25% |
| USDC | 2,500 | 25% |
| Crypto | 1,500 | 15% |
| Metals | 1,000 | 10% |

- Sum must equal 10,000 BPS
- `validateAllocationModel()` returns `true` on Sepolia
- `generateRebalancePlan()` produces signed deltas — **no on-chain execution**

---

## 6. Treasury Fee Routing (not GBIT reserves)

**Classification: ON-CHAIN ENFORCED (revenue splits)**

| Wallet | BPS | Purpose |
|--------|-----|---------|
| Operations | 4,000 | Platform operations |
| Development | 2,500 | Development fund |
| Emergency | 1,500 | Emergency fund |
| Insurance | 1,000 | Insurance fund |
| Growth | 1,000 | Growth fund (fee revenue) |

> Treasury `growthWallet` receives **fee revenue share**, not the 3.5M GBIT Growth Reserve. Naming is documented to prevent confusion.

---

## 7. Rewards Implementation

**Classification: PARTIALLY IMPLEMENTED**

### Implemented on-chain

| Feature | Contract | Status |
|---------|----------|--------|
| Participant registration | `RewardsManagerV2` | ✅ Owner-only |
| Reward vesting window (max 5 years) | `MAX_REWARD_DURATION` | ✅ |
| Claim from pre-funded pool | `claimRewards()` | ✅ STEP 48 validated |
| 5% annual accrual formula | `calculateRewards()` | ✅ View function only |
| Emergency pause gating | Spec v1.0 | ✅ |

### Not implemented / limitations

| Feature | Status | Notes |
|---------|--------|-------|
| Automatic accrual to claimable balance | ❌ | Owner must call `updateRewardBalance()` |
| Owner discretionary balance override | ⚠️ | Bypasses accrual formula — trust assumption |
| Ecosystem reserve auto-funding | ❌ | Manual GBIT transfer to `RewardsManagerV2` |
| On-chain 5% annual **release cap** (supply-wide) | ❌ | Not protocol-enforced |
| Staking integration | ❌ | Reserved storage slots only |

### Rewards flow (validated STEP 48)

```text
Owner: registerParticipant → updateRewardBalance → transfer GBIT to RewardsManagerV2
Participant: claimRewards() → GBIT transferred from pool
```

---

## 8. Release Controls

| Control | Enforced | Mechanism |
|---------|----------|-----------|
| 10M supply cap | ✅ | `GoldbitToken` |
| 5% annual accrual (rewards view) | ⚠️ Partial | `calculateRewards()` only |
| 5% annual release (supply-wide) | ❌ | Not implemented |
| Vesting for private allocation | ❌ | Future / off-chain |
| Timelock on GBIT transfers | ❌ | Standard ERC20 |
| Governance timelock on module changes | ✅ | 48h when governance path used |

---

## 9. Known Limitations (auditor checklist)

| # | Limitation | Severity | Mitigation path |
|---|------------|----------|-----------------|
| L-01 | 100% GBIT in single deployer wallet | CRITICAL | STEP 46B.5 custody transfers |
| L-02 | Software deployer key (not hardware) | CRITICAL | Hardware wallet migration |
| L-03 | No on-chain bucket enforcement | HIGH | Disclosure + allocation register |
| L-04 | `updateRewardBalance` owner discretion | HIGH | Governance policy / future constraints |
| L-05 | No token transfer pause | MEDIUM | By design |
| L-06 | No upgradeable proxy / migration path | LOW | Immutable contracts |
| L-07 | Portfolio rebalance plan not executed on-chain | LOW | Future execution layer |
| L-08 | XAU/XAG oracles not on Sepolia | LOW | Mainnet feed planning |

---

## 10. Enforced vs Documented Summary

### Enforced by smart contracts

1. 10,000,000 GBIT hard cap
2. Burn-only supply reduction
3. Portfolio allocation BPS sum = 10,000
4. Treasury fee BPS routing
5. Loyalty participant max duration + claim-from-pool
6. Emergency pause gating
7. Oracle staleness + failover
8. Rules sleeve state machine
9. Recovery 7-day confirmation timer
10. Governance timelock + action hash binding

### Documented / operational only

1. 500K / 6M / 3.5M GBIT bucket segregation
2. Private allocation vesting
3. Ecosystem reserve pre-funding policy
4. Supply-wide 5% annual release limit
5. Phase 2 multisig governance activation
6. Custody wallet hardware requirements

---

## 11. Reference Documents

| Document | Path |
|----------|------|
| Tokenomics audit | `TOKENOMICS_IMPLEMENTATION_AUDIT.md` |
| Custody plan | `docs/governance/TOKEN_CUSTODY_PLAN.md` |
| Allocation architecture | `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md` |
| Custody manifest | `deployments/sepolia-v2/token-custody.json` |
| Deferral review | `STEP46B4B_DEFERRAL_REVIEW.md` |
| Wallet ownership | `CURRENT_WALLET_OWNERSHIP_REPORT.md` |

---

*Tokenomics disclosure for external audit. No contract modifications.*
