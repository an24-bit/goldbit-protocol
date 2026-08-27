# Tokenomics Implementation Audit

**Generated:** 2026-06-05  
**Scope:** Locked Goldbit tokenomics vs deployed Sepolia V2 contracts  
**Network:** Sepolia (`chainId` 11155111)  
**Token:** `GoldbitToken` — `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568`  
**Ownership status:** Pre-migration (deployer owns all Ownable modules)

---

## Locked Tokenomics Reference

| Bucket | Amount | % of 10M |
|--------|--------|----------|
| Maximum supply cap | 10,000,000 GBIT | 100% |
| Private allocation | 500,000 GBIT | 5% |
| Ecosystem reserve | 6,000,000 GBIT | 60% |
| Growth reserve | 3,500,000 GBIT | 35% |

Additional locked constraints audited: vesting, loyalty rewards, 5% annual release limit, founder/owner controls.

---

## Audit Summary

| # | Item | Classification |
|---|------|----------------|
| 1 | Maximum supply (10M cap) | **IMPLEMENTED** |
| 2 | Private allocation (500K) | **DOCUMENTED ONLY** |
| 3 | Ecosystem reserve (6M) | **DOCUMENTED ONLY** |
| 4 | Growth reserve (3.5M) | **DOCUMENTED ONLY** |
| 5 | Vesting | **PARTIALLY IMPLEMENTED** |
| 6 | Loyalty rewards | **PARTIALLY IMPLEMENTED** |
| 7 | Annual release limits (5%) | **PARTIALLY IMPLEMENTED** |
| 8 | Founder / owner controls | **IMPLEMENTED** (as designed — broad pre-migration) |

**Overall:** Supply cap is the only fully enforced tokenomics constraint. Allocation buckets, reserves, and most release mechanics are **operational/documentation targets**, not on-chain enforced economics.

---

## 1. Maximum Supply — 10,000,000 Token Cap

**Classification: IMPLEMENTED**

### On-chain enforcement

```15:24:contracts/GoldbitToken.sol
    /// @notice Absolute maximum total supply: 10,000,000 GBIT (18 decimals).
    uint256 public constant MAX_SUPPLY = 10_000_000 * 10 ** 18;

    constructor() ERC20("Goldbit", "GBIT") {
        _mint(msg.sender, MAX_SUPPLY);
    }
```

| Property | Enforced? | Mechanism |
|----------|-----------|-----------|
| Hard cap at 10M | ✅ | `MAX_SUPPLY` constant; single constructor mint |
| No further minting | ✅ | No `mint()` function exposed |
| Supply reduction | ✅ | `ERC20Burnable` — any holder may burn |

### Sepolia deployment verification

| Field | On-chain value |
|-------|----------------|
| `MAX_SUPPLY()` | `10,000,000.0` GBIT |
| `totalSupply()` | `10,000,000.0` GBIT |
| Deployer balance | `10,000,000.0` GBIT (100%) |

The cap is enforced at the token contract level. No module can inflate supply.

---

## 2. Private Allocation — 500,000 GBIT

**Classification: DOCUMENTED ONLY**

### Expected behavior

500,000 GBIT (5% of supply) reserved for private allocation per locked tokenomics.

### On-chain reality

| Check | Result |
|-------|--------|
| Dedicated contract or storage slot | ❌ None |
| Locked vesting wallet | ❌ None |
| Enforced 500K cap | ❌ None |
| Automatic segregation at mint | ❌ Full 10M minted to deployer |

### Where it exists today

- **Not stored on-chain.** The entire supply sits in the deployer EOA (`0x411e9a6fD5347C3705C91B81ef3548406D055218`).
- `docs/reviews/TOKEN_CUSTODY_PLAN.md` describes *recommended* post-deploy transfers (reserve multisig, rewards pool) as **operator policy**, explicitly stating: *"No on-chain enforcement — policy is operational only."*

Private allocation is a **custody/accounting obligation**, not a smart-contract guarantee.

---

## 3. Ecosystem Reserve — 6,000,000 GBIT

**Classification: DOCUMENTED ONLY**

### Expected behavior

6,000,000 GBIT (60% of supply) held as ecosystem reserve.

### On-chain reality

| Check | Result |
|-------|--------|
| `EcosystemReserve` contract | ❌ Does not exist |
| Token balance locked to 6M | ❌ Not enforced |
| `RewardsManagerV2` pre-funded | ❌ Balance = 0 GBIT |
| Reserved storage slots | ⚠️ `_ecosystemIncentivesReserved` — empty placeholder slots only |

```51:54:contracts/RewardsManagerV2.sol
    uint256[8] private _stakingEngineReserved;
    uint256[8] private _governanceRewardsReserved;
    uint256[8] private _ecosystemIncentivesReserved;
    uint256[8] private _referralRewardsReserved;
```

These are **upgrade storage gaps** for future modules — not active reserve accounting.

### Where it would be stored (if implemented)

Per `TOKEN_CUSTODY_PLAN.md`, ecosystem/rewards funding would require:

```
GoldbitToken.transfer(RewardsManagerV2, amount)
```

No transfer has occurred on Sepolia. The 6M reserve exists only in tokenomics documentation.

---

## 4. Growth Reserve — 3,500,000 GBIT

**Classification: DOCUMENTED ONLY**

### Expected behavior

3,500,000 GBIT (35% of supply) held as growth reserve.

### On-chain reality

| Check | Result |
|-------|--------|
| `GrowthReserve` contract | ❌ Does not exist |
| 3.5M token lock | ❌ Not enforced |
| `TreasuryManagerV2.growthWallet` holds GBIT | ❌ Wallet receives **fee revenue**, not token reserve |

**Important distinction:** `TreasuryManagerV2.growthWallet` is a **revenue-routing address** for platform fees (ETH/ERC20), allocated at 1,000 BPS (10%) of incoming revenue — not the 3.5M GBIT growth *token* reserve.

```26:35:contracts/TreasuryManagerV2.sol
    uint256 public constant GROWTH_BPS = 1_000;
    // ...
    address public growthWallet;
```

Sepolia `growthWallet`: `0x6c3d78c1048c649F88e13fb76080Fee085340cbB` — configured for fee splits, holds 0 GBIT.

The 3.5M growth reserve is **not implemented** in deployed contracts.

---

## 5. Vesting

**Classification: PARTIALLY IMPLEMENTED**

### What is coded

`RewardsManagerV2` implements **participant loyalty reward vesting windows**, not token allocation vesting:

| Feature | Location | Enforced? |
|---------|----------|-----------|
| Vesting start/end timestamps | `Participant.rewardStartTimestamp` / `rewardEndTimestamp` | ✅ |
| Max vesting duration (5 years) | `MAX_REWARD_DURATION = 5 * 365 days` | ✅ At registration |
| Expiry after end timestamp | `_isExpired()`, `expireParticipant()` | ✅ |
| Claim blocked after expiry | `claimRewards()` | ✅ |
| Private/ecosystem/growth token vesting | — | ❌ Not coded |
| `VestingWallet` / cliff / linear unlock for allocations | — | ❌ Not coded |

```154:156:contracts/RewardsManagerV2.sol
        if (rewardEndTimestamp - rewardStartTimestamp > MAX_REWARD_DURATION) {
            revert RewardDurationExceedsMaximum();
        }
```

### What is missing

- No vesting for the 500K private allocation
- No vesting for the 6M ecosystem or 3.5M growth reserves
- No token lock contract preventing deployer from transferring full supply immediately

Vesting applies only to **registered loyalty reward participants** once an owner funds their claim balance.

---

## 6. Loyalty Rewards

**Classification: PARTIALLY IMPLEMENTED**

### What is coded (`RewardsManagerV2`)

| Function | Purpose |
|----------|---------|
| `registerParticipant()` | Owner registers wallet with vesting window + accrual basis |
| `updateRewardBalance()` | Owner sets claimable balance |
| `calculateRewards()` | View-only 5% annual accrual estimate |
| `claimRewards()` | Participant claims pre-set `rewardBalance` from contract pool |
| `getRewardPoolBalance()` | Returns `rewardToken.balanceOf(this)` |

### Funding mechanism

Rewards are **not auto-funded** from any reserve. Funding requires:

1. External `GoldbitToken.transfer(RewardsManagerV2, amount)` — manual
2. Owner `updateRewardBalance(wallet, amount)` — discretionary

```278:280:contracts/RewardsManagerV2.sol
        if (rewardToken.balanceOf(address(this)) < claimedAmount) {
            revert InsufficientRewardFunds();
        }
```

Claims fail if the pool is unfunded — but nothing prevents the owner from setting arbitrary balances or transferring unlimited GBIT to the contract.

### Sepolia state

| Field | Value |
|-------|-------|
| `RewardsManagerV2` GBIT balance | 0 |
| Registered participants | 0 |
| Reward pool | Unfunded |

Loyalty infrastructure exists; **funding linkage to ecosystem reserve is not automated**.

---

## 7. Annual Release Limits — 5% Protection

**Classification: PARTIALLY IMPLEMENTED**

### What is coded

```22:23:contracts/RewardsManagerV2.sol
    uint256 public constant MAX_ANNUAL_RATE_BPS = 500;
    uint256 public constant ANNUAL_RATE_BPS = 500;
```

The 5% cap is applied inside `_calculatePendingRewards()`:

```359:367:contracts/RewardsManagerV2.sol
        pendingRewards =
            (participant.accrualBasis * ANNUAL_RATE_BPS * elapsed) /
            (BPS_DENOMINATOR * SECONDS_PER_YEAR);

        uint256 maxForElapsed = (participant.accrualBasis * MAX_ANNUAL_RATE_BPS * elapsed) /
            (BPS_DENOMINATOR * SECONDS_PER_YEAR);
        if (pendingRewards > maxForElapsed) {
            pendingRewards = maxForElapsed;
        }
```

### Critical gap

| Path | 5% enforced? |
|------|--------------|
| `calculateRewards()` (view) | ✅ Formula capped at 500 BPS |
| `claimRewards()` (payout) | ❌ Pays `rewardBalance` set by owner via `updateRewardBalance()` |
| Token transfers from deployer | ❌ No rate limit |
| Global annual ecosystem release cap | ❌ Not implemented |

**Actual payouts bypass the 5% formula.** The owner can call `updateRewardBalance(wallet, anyAmount)` and participants claim that amount directly. Tests confirm this pattern (`flow04-rewards.test.js`, `RewardsManager.test.js`).

There is **no protocol-wide annual release governor** limiting total GBIT outflows from reserves.

---

## 8. Founder / Owner Controls

**Classification: IMPLEMENTED** (broad authority by design; pre-migration)

### GoldbitToken — no Ownable, holder-based control

| Power | Who holds it today | On-chain |
|-------|-------------------|----------|
| Transfer any amount of GBIT | Deployer (100% holder) | ✅ Unrestricted ERC20 `transfer` |
| Burn supply | Any holder | ✅ `ERC20Burnable` |
| Mint additional tokens | Nobody | ❌ Impossible (by design) |
| Pause transfers | Nobody | ❌ No pause mechanism |

### Ownable modules — deployer is current owner (pre-migration)

Verified on Sepolia — all owned by `0x411e9a6fD5347C3705C91B81ef3548406D055218`:

| Contract | Key owner powers |
|----------|------------------|
| **EmergencyController** | `activatePause`, `startIncidentReview`, `resumeOperations` |
| **GovernanceV2** | Create/approve/execute/cancel proposals; set timelock |
| **OracleManagerV2** | `registerAssetFeed`, update feeds, pause/unpause oracles, set heartbeat/deviation |
| **RulesEngineV2** | `registerAsset` (sleeve registration) |
| **AllocationEngineV2** | `updateAllocation` (portfolio target BPS) |
| **TreasuryManagerV2** | `setOperationsWallet`, `setDevelopmentWallet`, `setEmergencyWallet`, `setInsuranceWallet`, `setGrowthWallet` |
| **RewardsManagerV2** | `registerParticipant`, `updateRewardBalance`, `expireParticipant` |

### Post-migration target (not yet executed)

Per `docs/governance/AUTHORITY_MATRIX.md`:

- **Guardian Multisig** → `EmergencyController`
- **Governance Multisig** → `GovernanceV2`
- **GovernanceExecutorV2** → five operational modules (not RewardsManager direct governance for all admin — rewards admin stays executor-owned)

`GoldbitToken` is **excluded from ownership migration**. Whoever holds GBIT retains transfer control.

### Founder risk summary

| Risk | Severity | Notes |
|------|----------|-------|
| Deployer holds 100% supply | 🔴 High | No on-chain allocation splits |
| Deployer owns all admin roles pre-migration | 🔴 High | Full protocol control until STEP 47+ |
| Owner can bypass 5% accrual via `updateRewardBalance` | 🟡 Medium | Discretionary reward payouts |
| No token vesting locks | 🟡 Medium | Entire supply movable immediately |

---

## Contract vs Documentation Cross-Reference

| Tokenomics concept | Documented in | Implemented in | Match? |
|--------------------|---------------|----------------|--------|
| 10M supply cap | `GoldbitToken.sol`, `TOKEN_CUSTODY_PLAN.md` | `GoldbitToken.MAX_SUPPLY` | ✅ |
| 500K private | Locked tokenomics | — | ❌ |
| 6M ecosystem | Locked tokenomics, custody plan | Placeholder storage only | ❌ |
| 3.5M growth reserve | Locked tokenomics | — (confused with fee `growthWallet`) | ❌ |
| Loyalty vesting (5yr max) | `RewardsManagerV2.sol` | `MAX_REWARD_DURATION` | ✅ (rewards only) |
| 5% annual accrual | `RewardsManagerV2.sol` | `calculateRewards()` only | ⚠️ Partial |
| Portfolio allocation (25/25/25/15/10) | `AllocationEngineV2.sol` | Target BPS config | ✅ (portfolio, not token buckets) |
| Treasury fee split (40/25/15/10/10) | `TreasuryManagerV2.sol` | BPS constants | ✅ (revenue, not GBIT reserves) |

---

## Enforced vs Documented — Final Assessment

### Enforced by deployed smart contracts today

1. **10,000,000 GBIT hard cap** — mint once, no inflation path
2. **Burn-only supply reduction** — holders may destroy tokens
3. **Loyalty participant vesting windows** — max 5 years, expiry enforcement on claims
4. **5% accrual formula** — in `calculateRewards()` view function only
5. **Claim-from-pool semantics** — rewards paid only from pre-deposited ERC20 balance
6. **Module admin access control** — `onlyOwner` on configurable modules (currently deployer)
7. **Portfolio allocation targets** — `AllocationEngineV2` BPS model (asset sleeves, not token supply)
8. **Treasury fee routing** — deterministic revenue splits to five wallets

### Documented for future / operational implementation only

1. **500K private allocation** — no contract, no lock, no vesting schedule
2. **6M ecosystem reserve** — no reserve contract; manual transfer policy
3. **3.5M growth reserve** — not to be confused with `TreasuryManagerV2.growthWallet` (fee routing)
4. **Ecosystem → rewards auto-funding** — requires manual `transfer()` + owner balance updates
5. **Global 5% annual release protection** — no protocol-wide outflow governor
6. **Token allocation vesting** (founder/private/investor cliffs) — not implemented
7. **Staking, governance rewards, referral rewards** — reserved storage slots only
8. **Custody distribution** (70% reserve multisig, 10–15% rewards, etc.) — `TOKEN_CUSTODY_PLAN.md` operator checklist

### Partially enforced (important caveats)

| Mechanism | What works | What does not |
|-----------|------------|---------------|
| Vesting | Reward participant time windows | Token allocation vesting |
| Loyalty rewards | Registration, claims, pool checks | Auto-funding, accrual-linked payouts |
| 5% annual limit | `calculateRewards()` math | `updateRewardBalance()` / `claimRewards()` payout path |
| Growth reserve | Fee revenue growth wallet (10% BPS) | 3.5M GBIT token reserve |

---

## Recommendations

1. **Do not treat allocation buckets as enforced** until explicit custody transfers and/or vesting contracts are deployed and funded.
2. **Before mainnet:** implement either (a) `VestingWallet` contracts per bucket, or (b) multisig custody with on-chain transfer schedule — current design relies entirely on operator discipline.
3. **Close the 5% bypass:** wire `claimRewards()` to accrual-calculated amounts or cap `updateRewardBalance()` increases per period.
4. **Fund `RewardsManagerV2`** explicitly when testing loyalty flows; 0 GBIT on Sepolia today.
5. **Execute custody plan** from `TOKEN_CUSTODY_PLAN.md` and record balances in `token-custody.json` — still operational, not automatic.
6. **Complete ownership migration** to reduce deployer module powers; note token custody remains separate from module ownership.

---

## Audit Verdict

The locked Goldbit tokenomics model is **predominantly documented, not enforced on-chain**. Only the **10M supply cap** is fully implemented in `GoldbitToken`. Allocation reserves (500K / 6M / 3.5M), global release limits, and token-level vesting require **future contracts or operational custody procedures** not present in the current Sepolia deployment.

| Layer | Status |
|-------|--------|
| Supply inflation protection | ✅ Enforced |
| Allocation bucket enforcement | ❌ Documented only |
| Reserve storage | ❌ Documented only |
| Loyalty / vesting / 5% release | ⚠️ Partially implemented |

---

*Audit based on contract source review, Sepolia on-chain state (2026-06-05), and 48 passing RewardsManager/RewardsManagerV2 unit tests.*
