# Goldbit V2 — Auditor Q&A Preparation

**Version:** 1.0  
**Date:** 2026-06-06  
**Purpose:** Anticipated auditor questions with documented answers

---

## How to Use This Document

Each section lists **likely auditor questions** followed by **approved answers** grounded in deployed contracts, validation reports, and governance documentation. Answers should be used as briefing material during kickoff calls and written clarification requests.

---

## 1. Founder Control Model

### Q1.1 Who controls the protocol today?

**Answer:** A single founder/deployer EOA (`0x411e9a6fD5347C3705C91B81ef3548406D055218`) owns all Ownable modules and holds ~100% of GBIT. This is **Phase 1 founder control** — documented in `docs/governance/TOKEN_CUSTODY_PLAN.md`, `token-custody.json`, and `CURRENT_WALLET_OWNERSHIP_REPORT.md`.

### Q1.2 Is centralization a bug or by design?

**Answer:** **By design** for Phase 1. The protocol implements access control correctly for a single-owner model. Centralization is a **trust assumption**, not a logic defect. STEP 47/48 validated behaviour under this model.

### Q1.3 What is the post-migration ownership target?

**Answer:** Documented in `scripts/lib/v2-ownership.js`:

| Contract | Future owner |
|----------|--------------|
| EmergencyController | Guardian Safe (`0x5C1D0131D926322C1751fd9Df26D0C791719a7e2`) |
| GovernanceV2 | Governance Safe (`0x1209C570805d37928A4B2637aa9fB167Fe9b5322`) |
| OracleManagerV2, RulesEngineV2, AllocationEngineV2, TreasuryManagerV2, RewardsManagerV2 | GovernanceExecutorV2 |

Migration is **deferred to Phase 2** when independent signers exist. `ownershipStatus: pending`.

### Q1.4 Why are protocol Safes deployed but inactive?

**Answer:** Safes are **future migration infrastructure** provisioned during STEP 44C. Phase 1 has no operational governance committee. LEGACY banners added to runbooks in STEP 46B.3A. They must not be marketed as active governance.

### Q1.5 What wallet type secures the deployer key?

**Answer:** Hardhat-generated software key in gitignored `.env` / `deployer.credentials.env`. **Not a hardware wallet.** Hardware migration is a pre-mainnet requirement (`PRE_MAINNET_ACTION_REGISTER.md`).

### Q1.6 Can the founder pause the protocol unilaterally?

**Answer:** Yes. `EmergencyController.activatePause()` is `onlyOwner`. Validated in STEP 47/48. Production mutators across integrated modules revert with `ProtocolOperationsPaused` during pause. Monitoring views remain available.

### Q1.7 Is GoldbitToken subject to ownership migration?

**Answer:** **No.** `GoldbitToken` has no Ownable. Control is holder-based. Whoever holds GBIT can transfer/burn. `transfer-ownership-v2.js` explicitly excludes GoldbitToken.

---

## 2. Tokenomics Implementation

### Q2.1 Is the 10M supply cap enforced?

**Answer:** **Yes.** `GoldbitToken.MAX_SUPPLY = 10_000_000 * 10**18`. Single constructor mint. No `mint()` function. Verified on Sepolia: `totalSupply() == MAX_SUPPLY()`.

### Q2.2 Are the 500K / 6M / 3.5M buckets enforced on-chain?

**Answer:** **No.** This is **Option A+** — supply cap on-chain; allocation buckets are operational custody policy only. Documented in `TOKENOMICS_IMPLEMENTATION_AUDIT.md` and `AUDIT_TOKENOMICS_DISCLOSURE.md`.

### Q2.3 Where is the 10M GBIT today?

**Answer:** ~100% in deployer EOA. Custody wallets are provisioned (TBD placeholders) but STEP 46B.5 transfers not executed. See `deployments/sepolia-v2/token-custody.json`.

### Q2.4 What is the difference between portfolio allocation and supply allocation?

**Answer:**

| Layer | Contract | What it controls |
|-------|----------|------------------|
| Portfolio allocation | `AllocationEngineV2` | Asset sleeve weights (gold/sovereign/usdc/crypto/metals BPS) |
| Supply allocation | Off-chain policy | Who holds GBIT (private/ecosystem/growth buckets) |

Auditors must not conflate these.

### Q2.5 Is there vesting for private allocation?

**Answer:** **Not on-chain.** No vesting contracts. 500K private allocation is a documented custody target, not a smart-contract guarantee.

### Q2.6 Is the 5% annual release limit enforced?

**Answer:** **Partially.** `RewardsManagerV2.calculateRewards()` implements 5% annual accrual as a **view function only**. There is **no protocol-wide release cap**. Owner can set arbitrary balances via `updateRewardBalance()`.

### Q2.7 Can supply be inflated after deployment?

**Answer:** **No.** No mint function. Only burn via `ERC20Burnable`.

---

## 3. Oracle Architecture

### Q3.1 How does oracle failover work?

**Answer:** `OracleManagerV2.getValidatedPrice()` probes primary and backup via `_probeFeed()`. Stale feeds (beyond heartbeat) marked unhealthy. If primary healthy → return primary. If primary unhealthy and backup healthy → return backup. If both unhealthy → `ALL_ORACLES_UNAVAILABLE`.

Validated on Sepolia for BTC/ETH/USDC (STEP 47/48). USDC primary stale with backup failover demonstrated.

### Q3.2 How is staleness detected?

**Answer:** `block.timestamp > updatedAt + heartbeatSeconds` in `_probeFeed()`. `getPrimaryPrice()` hard-reverts with `STALE_ORACLE_DATA` for stale primaries.

### Q3.3 What happens when primary and backup disagree?

**Answer:** When both healthy, deviation computed in BPS. If above `deviationThresholdBps` (default 500), `OracleWarning` emitted but primary price returned. Recovery assessments revert on `deviationDetected` (`OracleDisagreement`).

### Q3.4 Why are Sepolia Chainlink feeds sometimes stale?

**Answer:** Known testnet limitation — Chainlink Sepolia aggregators lack mainnet freshness incentives. Documented in STEP 46A as **external testnet issue**, not protocol defect. Pyth backup validated.

### Q3.5 Can governance register new oracle feeds post-migration?

**Answer:** **Not via GovernanceExecutorV2 today.** `registerAssetFeed()` is owner-only on `OracleManagerV2`. Initial feeds must be registered **before** ownership migration. Documented in `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`.

### Q3.6 Why are XAU/XAG not registered?

**Answer:** No native Sepolia Chainlink primary for gold/silver. `registerAssetFeed()` requires both primary and backup. Registration correctly skipped without fabricated addresses.

### Q3.7 Who can update oracle feeds?

**Answer:** Phase 1: deployer as `OracleManagerV2` owner. Post-migration: `GovernanceExecutorV2` for allowlisted actions (`ORACLE_UPDATE_PRIMARY_V1`, etc.) — not initial registration.

### Q3.8 How are adapter prices normalized?

**Answer:** `ChainlinkAdapter` and `PythCacheAdapter` normalize to 18 decimals via `getPriceData()`. Adapter contracts audited in scope.

---

## 4. Custody Architecture

### Q4.1 What is the custody model?

**Answer:** Phase 1 founder-controlled dedicated wallets per `token-custody.json`:

| Bucket | Amount | Wallet status |
|--------|--------|---------------|
| Private allocation | 500,000 GBIT | TBD |
| Ecosystem reserve | 6,000,000 GBIT | TBD |
| Growth reserve | 3,500,000 GBIT | TBD |

Founder controls all three wallets during Phase 1. Separate wallets for operational discipline, not governance decentralization.

### Q4.2 Why haven't allocation transfers been executed?

**Answer:** Deferred per `STEP46B4B_DEFERRAL_REVIEW.md` until after STEP 47/48 validation and hardware wallet finalization. Structure provisioned in STEP 46B.4; transfers are STEP 46B.5.

### Q4.3 Are protocol Safes custody wallets?

**Answer:** **No.** Protocol Safes are excluded from GBIT allocation in `token-custody.json` → `excludedWallets.protocolSafes`. They are future **ownership** targets, not custody buckets.

### Q4.4 Are treasury wallets custody wallets?

**Answer:** **No.** Treasury wallets receive **fee revenue** (ETH/ERC20), not GBIT allocation buckets. Listed in `excludedWallets.treasuryFeeWallets`.

### Q4.5 What happens if the deployer key is compromised?

**Answer:** CRITICAL impact — full GBIT + all admin control. Mitigation: hardware wallet migration, key segregation, custody transfers to separate wallets. Documented as top threat in `AUDIT_THREAT_MODEL.md` (C-01, C-03).

### Q4.6 Is there an on-chain allocation register?

**Answer:** Off-chain documentation: `docs/governance/ALLOCATION_RELEASE_REGISTER.md`. No on-chain enforcement.

---

## 5. Reward System

### Q5.1 How are rewards funded?

**Answer:** **Claim-from-pool.** Owner transfers GBIT to `RewardsManagerV2`, sets participant balance via `updateRewardBalance()`, participant calls `claimRewards()`. Pool must hold sufficient GBIT or claim reverts (`InsufficientRewardFunds`). Validated STEP 48.

### Q5.2 Can the owner set arbitrary reward amounts?

**Answer:** **Yes.** `updateRewardBalance()` is owner-only and sets the claimable balance directly, bypassing `calculateRewards()` accrual. This is a **disclosed trust assumption** (IMPORTANT finding).

### Q5.3 What does `calculateRewards()` do?

**Answer:** View function implementing 5% annual accrual formula. Does **not** automatically update claimable balance. Used for off-chain pipelines via `emitRewardsCalculated()`.

### Q5.4 What are participant constraints?

**Answer:** Max reward duration 5 years (`MAX_REWARD_DURATION`). Registration owner-only. Claim blocked during global pause. Double-claim prevented via `RewardAlreadyClaimed`.

### Q5.5 Is rewards admin in the governance executor?

**Answer:** **No.** `RewardsManagerV2` admin functions are not in `GovernanceExecutorV2` allowlist. Post-migration, executor owns RewardsManager but governance action types for rewards admin are not defined in v1.

### Q5.6 What token is used for rewards?

**Answer:** `GoldbitToken` (GBIT) — immutable `rewardToken` in constructor.

---

## 6. Treasury Controls

### Q6.1 How are fees split?

**Answer:** Fixed BPS constants in `TreasuryManagerV2`:

| Wallet | BPS |
|--------|-----|
| Operations | 4,000 (40%) |
| Development | 2,500 (25%) |
| Emergency | 1,500 (15%) |
| Insurance | 1,000 (10%) |
| Growth | 1,000 (10%) |

Growth wallet receives remainder after integer division. Validated STEP 47/48.

### Q6.2 Can the owner redirect treasury wallets?

**Answer:** **Yes.** `setOperationsWallet()`, etc. are owner-only. Gated by emergency state (blocked during pause). Phase 1: deployer. Post-migration: via governance executor `TREASURY_SET_WALLET_V1`.

### Q6.3 Is fee distribution blocked during emergency?

**Answer:** **Yes.** `distributeFees()` uses `whenOperationsActive` modifier. `receive()` still accepts ETH during pause. Validated STEP 48.

### Q6.4 What assets can the treasury distribute?

**Answer:** Native ETH (`distributeFees()`) and any ERC20 (`distributeFees(address token)`). Uses `SafeERC20`.

### Q6.5 Does treasury hold GBIT reserves?

**Answer:** Treasury routes **incoming fee revenue**, not the 6M ecosystem GBIT reserve. Ecosystem reserve is a separate custody bucket (off-chain policy).

---

## 7. Rules Engine & Recovery

### Q7.1 What is the drawdown threshold?

**Answer:** 7% (`MAX_DRAWDOWN_BPS = 700`). Safety exit triggered when validated price falls below `highWaterMark * 0.93`.

### Q7.2 What is the sleeve state machine?

**Answer:** `ACTIVE → SAFETY_EXIT → RECOVERY_MONITOR → ACTIVE` (via `triggerRecovery()`). Validated through RECOVERY_MONITOR on Sepolia STEP 48.

### Q7.3 How does recovery confirmation work?

**Answer:** `RecoveryCoordinatorV2` manages 7-day timer (`RECOVERY_CONFIRMATION_SECONDS`). Requires passing EMA/volatility checks across consecutive assessments. `triggerRecovery()` requires all flags including `sevenDayConfirmation`. Full path validated locally in `RecoveryCoordinatorIntegration.test.js`.

### Q7.4 Who can submit recovery assessments?

**Answer:** **Permissionless** — any address can call `submitAssessment()`. Gated by on-chain validation (price tolerance, volatility, oracle health). No fund movement.

### Q7.5 Can recovery proceed during global pause?

**Answer:** **No.** `triggerRecovery()` and `submitAssessment()` require `EmergencyController` NORMAL state.

---

## 8. Governance

### Q8.1 What is the timelock duration?

**Answer:** Default 48 hours (`DEFAULT_TIMELOCK_DURATION = 172800`). Owner can update via `setTimelockDuration()`.

### Q8.2 How are proposal actions bound?

**Answer:** `approveProposal()` stores `keccak256(abi.encode(actions))` as `actionsHash`. `executeProposal()` verifies hash match or reverts `ActionsHashMismatch`.

### Q8.3 What actions can the executor perform?

**Answer:** Allowlisted in `GovernanceExecutorV2`: oracle feed updates, heartbeat, deviation, allocation update, treasury wallet set, rules asset register. See action type constants in contract.

### Q8.4 Can proposals be cancelled during pause?

**Answer:** **Yes.** `cancelProposal()` is **not** gated by `whenOperationsActive`. Available during PAUSED and INCIDENT_REVIEW.

---

## 9. General / Process

### Q9.1 Are contracts upgradeable?

**Answer:** **No.** No proxy pattern. Immutable deployments. Fixes require redeployment.

### Q9.2 Are contracts verified on Etherscan?

**Answer:** **Not yet.** `ETHERSCAN_API_KEY` was unset at STEP 45. Pre-mainnet action item.

### Q9.3 What Solidity version and dependencies?

**Answer:** Solidity 0.8.20. OpenZeppelin Contracts 5.0.2. Hardhat 2.22.10.

### Q9.4 What should auditors treat as out of scope?

**Answer:** V1 contracts, `AssetVault.sol`, deployment/validation scripts, off-chain ops. See `AUDITOR_HANDOFF_PACKAGE.md` Section 3.

### Q9.5 Has the protocol been validated on live network?

**Answer:** **Yes.** Sepolia STEP 47 (module validation) and STEP 48 (E2E). Reports and JSON snapshots in `deployments/sepolia-v2/`.

---

*Q&A preparation for external audit engagement. No contract modifications.*
