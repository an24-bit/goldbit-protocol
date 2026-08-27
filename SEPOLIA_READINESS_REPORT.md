# Goldbit Sepolia Readiness Audit

**Audit date:** 2026-06-04  
**Repository:** goldbit-platform  
**Scope:** STEP 41 — Sepolia readiness (read-only audit; no deployments, no contract changes)  
**Test baseline:** 264 passing (`npm test`)

---

## Executive Summary

**Overall Status:** NOT READY

The V2 protocol stack is **functionally complete and well-tested** on local Hardhat. Deployment, ownership migration, and validation **framework scripts exist** and follow sound architectural patterns (CREATE-address prediction for immutable cross-links, env-driven configuration, phased ownership validation).

However, the repository is **not yet ready for a safe first public Sepolia deployment** because:

1. **No Sepolia deployment has been executed** — `deployments/sepolia-v2/addresses.json` remains a null-address template.
2. **Critical operational gap:** `OracleManagerV2.registerAssetFeed()` is **not** exposed through `GovernanceExecutorV2`, so initial feed registration must occur **before** ownership migration; current documentation incorrectly states feeds can be registered via governance afterward.
3. **Missing operator tooling** for adapter deployment, feed registration, Etherscan verification, and ownership rollback.
4. **Incomplete environment documentation** — `.env.example` lacks treasury wallet and multisig variables required for production-like Sepolia ops.
5. **GoldbitToken custody** (10M GBIT minted to deployer) has no documented migration path.

Framework quality is good; **operational readiness and documentation gaps** block first public deployment.

---

## Deployment Readiness

**PASS / FAIL:** **FAIL** (framework PASS; production deploy FAIL)

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| D-01 | `scripts/deploy/deploy-sepolia-v2.js` enforces `network.name === "sepolia"`, `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, and `chainId === 11155111`. | ✅ |
| D-02 | No hardcoded localhost, Anvil, or development addresses in `scripts/deploy/`, `scripts/lib/`, or `deployments/sepolia-v2/`. Hardhat default addresses exist only in `deployments/local-v2/` (expected). | ✅ |
| D-03 | No hardcoded private keys or RPC URLs in deployment scripts. `hardhat.config.js` correctly sources `SEPOLIA_RPC_URL` and `PRIVATE_KEY` from env. | ✅ |
| D-04 | Deployment order matches canonical V2 stack: Token → EC → Oracle → Rules+Recovery (nonce prediction) → Allocation → Treasury → Rewards → Governance+Executor (nonce prediction). | ✅ |
| D-05 | Manifest writes to `deployments/sepolia-v2/addresses.json` with metadata (`network`, `chainId`, `deployedAt`, `deployer`, `ownershipStatus`, `treasuryWallets`, nested `contracts`). | ✅ |
| D-06 | Post-deploy inline validation checks bytecode, immutable links, emergency NORMAL state, and pre-migration deployer ownership. | ✅ |
| D-07 | `deployment-report.md` generated on deploy with addresses, constructor links, and validation table. | ✅ |
| D-08 | npm scripts registered: `deploy:sepolia-v2`, `ownership:transfer-v2`, `validate:ownership-v2`. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| D-09 | **Sepolia not deployed.** Template manifest has null addresses; no on-chain verification possible. | 🔴 P1 |
| D-10 | **Sepolia deploy validation is thinner than local.** `deploy-local-v2.js` additionally validates treasury wallet wiring, allocation totals (10_000 BPS), timelock duration (48h), and `isNormal()`. Sepolia script omits these checks. | 🟡 P2 |
| D-11 | **Treasury wallet fallback.** If `TREASURY_*_WALLET` env vars are unset, script falls back to Hardhat signers 1–5. On Sepolia with a single `PRIVATE_KEY` account this throws — but the fallback path is unsafe if misconfigured with multiple derived accounts. Sepolia runbook should require explicit treasury env vars. | 🟡 P2 |
| D-12 | **No idempotent / resumable deploy.** CREATE-address prediction for `RecoveryCoordinatorV2` and `GovernanceExecutorV2` requires uninterrupted sequential deploy from a known deployer nonce. A mid-deploy failure leaves an inconsistent stack with immutable mis-wiring; redeploy from scratch is required. | 🟡 P2 |
| D-13 | **Adapters not deployed.** `ChainlinkAdapter` and `PythCacheAdapter` are not part of `deploy-sepolia-v2.js`. Operators must deploy adapters separately before feed registration. | 🔴 P1 |
| D-14 | **No Etherscan verification script.** Post-deploy checklist mentions verification; no `scripts/verify/` or Hardhat verify task wrapper exists. | 🟡 P2 |
| D-15 | **Manifest schema inconsistency.** `deployments/local-v2/addresses.json` uses flat address map; `deployments/sepolia-v2/addresses.json` uses nested `contracts`. Ownership tooling handles both via `manifest.contracts \|\| manifest`, but operators switching between environments may confuse formats. | 🟢 P3 |
| D-16 | **`deployments/local-v2/addresses.json` is stale** — missing `RecoveryCoordinatorV2` and `GovernanceExecutorV2`. Does not block Sepolia but signals manifest hygiene risk. | 🟢 P3 |

---

## Ownership Readiness

**PASS / FAIL:** **FAIL**

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| O-01 | Ownership migration sequence in `scripts/lib/v2-ownership.js` matches STEP 39 architecture: EC → Guardian; Governance → Governance Multisig; five modules → GovernanceExecutorV2. | ✅ |
| O-02 | `transfer-ownership-v2.js` supports `DRY_RUN`, manifest override (`MANIFEST_PATH`), signer-as-current-owner guard, skip-if-already-transferred, and report generation. | ✅ |
| O-03 | `validate-ownership-v2.js` supports `OWNERSHIP_PHASE=pre\|post`, immutable link checks, and non-zero exit codes on failure. | ✅ |
| O-04 | OpenZeppelin 5 `Ownable` uses single-step `transferOwnership` — compatible with Gnosis Safe as direct owner (no `acceptOwnership` step). | ✅ |
| O-05 | Transfer order preserves deployer module ownership until after GovernanceV2 is transferred (steps 3–7 still executable by deployer key). | ✅ |

#### Ownership paths (per contract)

| Contract | Post-migration owner | Tooling coverage | Status |
|----------|---------------------|------------------|--------|
| GoldbitToken | Deployer EOA (no Ownable) | **Not in migration sequence** | ⚠️ Gap |
| EmergencyController | Guardian Multisig | Transfer + validate | ✅ |
| GovernanceV2 | Governance Multisig | Transfer + validate | ✅ |
| OracleManagerV2 | GovernanceExecutorV2 | Transfer + validate | ✅ |
| RulesEngineV2 | GovernanceExecutorV2 | Transfer + validate | ✅ |
| AllocationEngineV2 | GovernanceExecutorV2 | Transfer + validate | ✅ |
| TreasuryManagerV2 | GovernanceExecutorV2 | Transfer + validate | ✅ |
| RewardsManagerV2 | GovernanceExecutorV2 | Transfer + validate | ✅ |
| RecoveryCoordinatorV2 | N/A (not Ownable) | Link validation only | ✅ |
| GovernanceExecutorV2 | N/A (not Ownable) | Link validation only | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| O-06 | **GoldbitToken has no ownership path.** Full `MAX_SUPPLY` (10M GBIT) minted to deployer in constructor. No documented custody transfer to treasury, vesting, or multisig. Deployer retains entire supply after protocol ownership migration. | 🔴 P1 |
| O-07 | **RewardsManagerV2 admin not governable via executor.** `GovernanceExecutorV2` allowlist covers Oracle, Allocation, Treasury wallets, and Rules `registerAsset` — but **not** `RewardsManagerV2.registerParticipant`, `updateRewardBalance`, or `expireParticipant`. After migration, rewards admin requires direct executor EOA calls (executor is not Ownable) or a future allowlist extension. | 🟡 P2 |
| O-08 | **No ownership rollback script or documented procedure.** Partial migration failure requires manual multisig/executor `transferOwnership` back to deployer. No `scripts/ownership/rollback-ownership-v2.js` or runbook section. | 🟡 P2 |
| O-09 | **Multisig addresses not configured.** `guardianMultisig` and `governanceMultisig` are null in template manifest; `.env.example` does not list `GUARDIAN_MULTISIG_ADDRESS` or `GOVERNANCE_MULTISIG_ADDRESS`. | 🔴 P1 |
| O-10 | **Deployer key exposure window.** Between deploy and ownership migration, deployer owns all modules and holds all GBIT. Runbook should specify minimal time gap and immediate migration after feed registration. | 🟡 P2 |

---

## Oracle Readiness

**PASS / FAIL:** **FAIL**

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| OR-01 | `OracleManagerV2` implements primary/backup feeds, per-asset heartbeat staleness (`_probeFeed`), deviation detection with `OracleWarning` events, failover in `getValidatedPrice`, and per-asset pause/unpause. | ✅ |
| OR-02 | `ChainlinkAdapter` normalizes aggregator decimals to 18; validates incomplete rounds, non-positive answers, and clock skew. Staleness delegated to OracleManager heartbeat. | ✅ |
| OR-03 | `PythCacheAdapter` implements hybrid cache model with `refresh()` keeper path and confidence bounds; integrates with OracleManager via `IGoldbitPriceFeed`. | ✅ |
| OR-04 | `feeds.manifest.json` template includes required fields: `asset`, `provider`, `role`, `aggregator`, `adapter`, `heartbeat`, `lastVerifiedBlock`. | ✅ |
| OR-05 | Oracle failure handling tested: `ALL_ORACLES_UNAVAILABLE`, stale data, deviation warnings, asset-level pause, global emergency pause blocks `getValidatedPrice`. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| OR-06 | **Feed manifest has no real Sepolia addresses.** All `aggregator` and `adapter` fields are `null`; `lastVerifiedBlock` is `null`. | 🔴 P1 |
| OR-07 | **Manifest asset coverage incomplete.** Template covers GOLD, BTC, ETH, USDC only. `OracleManagerV2` defines seven assets (also SOVEREIGN, SILVER, PLATINUM). | 🟡 P2 |
| OR-08 | **Initial feed registration blocked post-migration.** `registerAssetFeed()` is `onlyOwner` on `OracleManagerV2` but is **not** in `GovernanceExecutorV2` allowlist (only `updatePrimaryFeed`, `updateBackupFeed`, `setHeartbeat`, `setDeviationThreshold`). After ownership migration, **no governance path exists to register new feeds**. | 🔴 P1 |
| OR-09 | **README step 5 is incorrect.** `deployments/sepolia-v2/README.md` says "register feeds via governance proposals" — this is **not possible** for initial registration without a contract/tooling change. Feeds must be registered by deployer **before** `ownership:transfer-v2`. | 🔴 P1 |
| OR-10 | **No feed registration or adapter deploy scripts.** No `scripts/oracle/register-feeds-v2.js` or manifest-driven registration tooling. | 🟡 P2 |
| OR-11 | **Pyth keeper operations undefined.** `PythCacheAdapter` requires periodic `refresh()`; no keeper runbook, bot, or cron documented for Sepolia. | 🟡 P2 |
| OR-12 | **Decimal normalization assumes adapter layer.** OracleManager reads normalized 18-decimal prices from adapters; operators must deploy one adapter per aggregator/price-id — not documented in deploy runbook. | 🟡 P2 |

---

## Governance Readiness

**PASS / FAIL:** **FAIL**

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| G-01 | `GovernanceV2` designed for founder phase (`onlyOwner` propose/approve/execute) with 48h on-chain timelock — compatible with multisig-as-owner pattern. | ✅ |
| G-02 | Reserved storage slots (`_multisigReserved`, `_daoVotingReserved`, etc.) preserve upgrade path for future DAO/multisig voting without breaking layout. | ✅ |
| G-03 | `GovernanceExecutorV2` enforces proposal-bound action hashes, emergency gating, and typed allowlist — tested in GE-* and GE-INT-* suites. | ✅ |
| G-04 | `cancelProposal` remains available during global pause (not gated by `whenOperationsActive`) — tested in integration flows. | ✅ |
| G-05 | Ownership transfer to Governance Multisig documented and scripted. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| G-06 | **Governance Multisig not yet configured** (null in manifest / env). | 🔴 P1 |
| G-07 | **Allowlist gaps limit post-migration governance.** Missing actions: `registerAssetFeed`, `pauseAssetOracle` / `unpauseAssetOracle`, all `RewardsManagerV2` admin functions. Oracle pause is owner-only on OracleManager (executor-owned post-migration) — callable only if executor is given a direct call path (it has none for pause). Guardian can global-pause via EC; per-asset oracle pause requires OracleManager owner. | 🟡 P2 |
| G-08 | **Timelock is internal, not external TimelockController.** Compatible with multisig workflow but operators must understand 48h delay is enforced in `GovernanceV2`, not a separate timelock contract. Document for operators. | 🟢 P3 |
| G-09 | **No governance smoke-test runbook for Sepolia** (create → approve → execute proposal against live addresses). | 🟡 P2 |

---

## Emergency Readiness

**PASS / FAIL:** **PASS** (architecture); **FAIL** (operational configuration)

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| E-01 | `EmergencyController` state machine: NORMAL → PAUSED → INCIDENT_REVIEW → NORMAL. Owner-only transitions with incident metadata audit trail. | ✅ |
| E-02 | All V2 operational modules gate mutators via `whenOperationsActive` / `ProtocolOperationsPaused` — verified in 264 tests including FLOW 6 global pause. | ✅ |
| E-03 | Emergency ownership path scripted: `EmergencyController` → Guardian Multisig. | ✅ |
| E-04 | Recovery path via `RecoveryCoordinatorV2.submitAssessment()` → `RulesEngineV2.updateRecoveryConditions()` with oracle health checks, price tolerance, volatility bounds, and 7-day confirmation timer. | ✅ |
| E-05 | Oracle per-asset pause (`pauseAssetOracle`) allowed during global PAUSED; `unpauseAssetOracle` requires NORMAL — correct freeze/unfreeze semantics. | ✅ |
| E-06 | Monitoring views (`getOracleHealth`, treasury getters, governance views) available during pause per spec. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| E-07 | **Guardian Multisig not configured** — emergency controls cannot be exercised by intended operator until migration completes. | 🔴 P1 |
| E-08 | **`submitAssessment` is permissionless.** Any address can submit recovery assessments when sleeve is in `RECOVERY_MONITOR`. May be intentional (keeper model) but should be documented for Sepolia operators. | 🟢 P3 |
| E-09 | **No emergency drill runbook** (pause → incident review → resume) for Sepolia operators. | 🟡 P2 |

---

## Treasury Readiness

**PASS / FAIL:** **PASS** (architecture); **FAIL** (configuration)

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| T-01 | Treasury wallets configurable via env: `TREASURY_OPS_WALLET`, `TREASURY_DEV_WALLET`, `TREASURY_EMERGENCY_WALLET`, `TREASURY_INSURANCE_WALLET`, `TREASURY_GROWTH_WALLET`. | ✅ |
| T-02 | `TreasuryManagerV2` constructor validates non-zero wallets and sets fixed BPS splits (40/25/15/10/10). | ✅ |
| T-03 | Post-migration ownership → `GovernanceExecutorV2`; wallet updates governable via `TREASURY_SET_WALLET_V1` action type. | ✅ |
| T-04 | Treasury initialization is safe at deploy — no external dependencies beyond wallet addresses and EC. | ✅ |
| T-05 | `distributeFees` correctly gated by emergency state; `receive()` accepts ETH during pause. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| T-06 | **Treasury env vars missing from `.env.example`.** Operators may omit configuration. | 🟡 P2 |
| T-07 | **Treasury addresses null in Sepolia template manifest.** Must be set before deploy. | 🔴 P1 |
| T-08 | **No post-deploy treasury validation in Sepolia deploy script** (local deploy validates all five wallet getters). | 🟡 P2 |

---

## Upgradeability Readiness

**PASS / FAIL:** **FAIL** (not applicable as upgradeable deployment)

### Findings

| ID | Finding | Severity |
|----|---------|----------|
| U-01 | **V2 stack is non-proxy, non-upgradeable.** Contracts deploy as immutable implementations. `GovernanceExecutorV2`, `RecoveryCoordinatorV2`, and adapter immutables cannot be rewired. | ℹ️ |
| U-02 | **Storage gaps exist** in V1 contracts and `EmergencyController` (`__gap` slots) but V2 operational modules (`OracleManagerV2`, `RulesEngineV2`, etc.) are **not** deployed behind proxies. | ℹ️ |
| U-03 | **No proxy admin, upgrade scripts, or upgrade validation tooling** in `scripts/`. | 🔴 P1 (if upgrades expected) |
| U-04 | **No documented migration strategy** for moving from V2 immutable deployment to future versions (redeploy + ownership re-migration + state migration). | 🟡 P2 |

**Assessment:** If the protocol intent is **immutable V2 testnet deployment**, upgradeability tooling is correctly absent but should be **explicitly documented as out-of-scope**. If upgrades are expected before mainnet, this is a blocking gap.

---

## Documentation Readiness

**PASS / FAIL:** **FAIL**

### Findings

#### Strengths

| ID | Finding | Severity |
|----|---------|----------|
| DOC-01 | `deployments/sepolia-v2/README.md` exists with deploy, ownership, and validate commands. | ✅ |
| DOC-02 | Ownership model table documents post-migration targets. | ✅ |
| DOC-03 | Post-deploy checklist in `deploy-sepolia-v2.js` report template covers multisig, ownership, feeds, Etherscan. | ✅ |
| DOC-04 | `.env.example` exists with `PRIVATE_KEY`, RPC URLs, and explorer API keys. | ✅ |

#### Gaps / Risks

| ID | Finding | Severity |
|----|---------|----------|
| DOC-05 | **No rollback procedure** for failed deploy, partial ownership migration, or incorrect multisig address. | 🔴 P1 |
| DOC-06 | **Incorrect oracle registration guidance** (see OR-09). | 🔴 P1 |
| DOC-07 | **`.env.example` incomplete** — missing treasury wallets, guardian/governance multisig addresses. | 🟡 P2 |
| DOC-08 | **`ownership-transfer-report.md` and `deployment-report.md` do not exist yet** for Sepolia (generated only on script execution). Expected for template phase but operators need to know these are outputs, not inputs. | 🟢 P3 |
| DOC-09 | **No Etherscan verification runbook** (command templates per contract). | 🟡 P2 |
| DOC-10 | **No GoldbitToken custody / distribution runbook.** | 🟡 P2 |
| DOC-11 | **No pre-migration checklist ordering** (deploy → deploy adapters → register feeds → fund rewards pool → migrate ownership → validate). | 🟡 P2 |
| DOC-12 | **No root-level `README.md` pointer** to Sepolia runbook (only `deployments/sepolia-v2/README.md`). | 🟢 P3 |

---

## Required Fixes Before Sepolia

### Priority 1 — Blocking

1. **Configure operator environment** before deploy: `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, all five `TREASURY_*_WALLET` addresses, `GUARDIAN_MULTISIG_ADDRESS`, `GOVERNANCE_MULTISIG_ADDRESS`.
2. **Establish oracle bootstrap procedure:** deploy `ChainlinkAdapter` / `PythCacheAdapter` per feed; call `OracleManagerV2.registerAssetFeed()` for each asset **while deployer still owns OracleManager** — before `ownership:transfer-v2`.
3. **Correct documentation:** fix README step 5 to reflect pre-migration feed registration; add ordered pre-migration checklist.
4. **Populate `feeds.manifest.json`** with verified Sepolia Chainlink aggregator addresses and deployed adapter addresses.
5. **Define GoldbitToken custody plan** (deployer EOA holds 10M GBIT; document transfer to ops wallet or testnet faucet strategy).
6. **Execute Sepolia deploy** and run `OWNERSHIP_PHASE=pre npm run validate:ownership-v2` before migration.
7. **Add rollback / incident procedure** for partial ownership migration and wrong multisig target.

### Priority 2 — High (should complete before public announcement)

1. Extend Sepolia deploy post-validation to match local parity (treasury wallets, timelock, allocation BPS).
2. Add Etherscan verification runbook or `scripts/verify/verify-sepolia-v2.js`.
3. Add feed registration helper script (manifest-driven, pre-migration guard).
4. Document Pyth keeper / `refresh()` operations for Sepolia.
5. Document RewardsManagerV2 admin path post-migration (direct executor calls or future allowlist).
6. Add emergency drill runbook (pause → review → resume).
7. Update `.env.example` with all Sepolia-required variables.
8. Complete `feeds.manifest.json` asset coverage (SOVEREIGN, SILVER, PLATINUM) or document intentional omission.

### Priority 3 — Medium (post-deploy hardening)

1. Refresh `deployments/local-v2/addresses.json` for manifest consistency.
2. Document permissionless `submitAssessment` operator expectations.
3. Document internal timelock vs external TimelockController distinction.
4. Document immutable-deployment / no-upgrade strategy for V2 testnet.
5. Add root README pointer to Sepolia runbook.

---

## Final Verdict

# NOT READY FOR FIRST SEPOLIA DEPLOYMENT

**Rationale:** Tooling and protocol code are mature (264 passing tests, sound architecture), but **operational prerequisites are unmet**: no live deployment, no configured multisigs/treasury wallets, no registered oracle feeds, incorrect feed-registration documentation, missing rollback/verification runbooks, and undefined GBIT custody.

**Recommended sequence once fixes are approved:**

```
1. Configure .env (RPC, key, treasury, multisigs)
2. npm run deploy:sepolia-v2
3. OWNERSHIP_PHASE=pre npm run validate:ownership-v2
4. Deploy adapters + registerAssetFeed (deployer-owned OracleManager)
5. DRY_RUN=true npm run ownership:transfer-v2
6. npm run ownership:transfer-v2
7. npm run validate:ownership-v2
8. Etherscan verify + governance smoke test + emergency drill
```

---

*This report is audit-only. No protocol contracts, tests, or business logic were modified. Await approval before implementing fixes.*
