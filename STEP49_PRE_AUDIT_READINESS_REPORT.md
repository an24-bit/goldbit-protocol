# STEP 49 — Pre-Audit Readiness Review

**Generated:** 2026-06-06  
**Type:** Read-only review — no changes made  
**Network:** Sepolia V2 (`chainId` 11155111)  
**Prerequisites:** STEP 47 protocol validation **PASS (with warnings)**; STEP 48 end-to-end validation **PASS**

---

## Executive Summary

Goldbit V2 on Sepolia has completed functional protocol and end-to-end validation. The smart-contract stack is **architecturally sound**, **well-tested locally (264 passing tests)**, and **operationally documented** for Phase 1 founder control. No critical **protocol defects** were identified in STEP 47/48.

Pre-audit readiness is **strong for smart-contract audit scope** with **known, documented centralization and custody gaps** appropriate to Phase 1. Several **operational and presentation items** should be completed during STEP 50 audit package preparation and before mainnet — not blockers to beginning that work.

| Category | Verdict |
|----------|---------|
| 1. Architecture Review | **PASS** |
| 2. Security Review | **WARNING** |
| 3. Tokenomics Review | **WARNING** |
| 4. Operational Readiness | **WARNING** |
| 5. Audit Readiness | **PASS** |
| 6. Risk Register | **PASS** (documented) |

---

## Validation Baseline

| Step | Result | Key evidence |
|------|--------|--------------|
| STEP 47 | PASS (warnings) | Oracle failover validated; 5/6 categories PASS |
| STEP 48 | PASS | Lifecycle through RECOVERY_MONITOR; rewards/treasury/governance/emergency E2E |
| Unit/integration tests | 264 passing | `npm test` |
| Supply cap | Verified | 10,000,000 GBIT on-chain |
| Ownership migration | Not executed | `ownershipStatus: pending` (by design Phase 1) |
| Custody transfers | Not executed | Deployer holds 100% GBIT |

**Live Sepolia gaps (documented, not protocol defects):**

- RECOVERY RESET → NORMAL (7-day timer) — validated locally in `RecoveryCoordinatorIntegration.test.js`
- Governance timelock execution (48h) — validated locally in integration tests
- XAU/XAG oracle feeds — not registered (no Sepolia Chainlink primary)

---

## 1. Architecture Review

**Verdict: PASS**

### Contract architecture

| Layer | Contracts | Role |
|-------|-----------|------|
| Token | `GoldbitToken` | Fixed 10M ERC20; no Ownable; burnable |
| Emergency | `EmergencyController` | Global pause state machine |
| Oracle | `OracleManagerV2` + adapters | Primary/backup failover, staleness, deviation |
| Rules | `RulesEngineV2` | Sleeve state machine (drawdown → safety exit → recovery monitor) |
| Recovery | `RecoveryCoordinatorV2` | Off-chain analytics validation; 7-day confirmation timer |
| Allocation | `AllocationEngineV2` | Portfolio target BPS (not GBIT supply buckets) |
| Treasury | `TreasuryManagerV2` | Fee routing to five wallets |
| Rewards | `RewardsManagerV2` | Participant registry; claim-from-pool |
| Governance | `GovernanceV2` + `GovernanceExecutorV2` | Founder proposals; timelock; allowlisted execution |

**Canonical V2 stack:** 10 contracts deployed on Sepolia. V1 contracts and `AssetVault` remain in repo but are **out of Sepolia deployment scope**.

### Module dependencies

```text
EmergencyController (immutable hub)
    ├── OracleManagerV2
    ├── RulesEngineV2 ←→ RecoveryCoordinatorV2
    ├── AllocationEngineV2
    ├── TreasuryManagerV2
    ├── RewardsManagerV2
    └── GovernanceV2 ←→ GovernanceExecutorV2
            └── (oracle, allocation, treasury, rules modules)

GoldbitToken — independent (holder-based control)
```

Immutable cross-links verified in STEP 47/48 governance validation.

### Trust assumptions

| Assumption | Phase 1 reality |
|------------|-----------------|
| Emergency owner acts in protocol interest | Founder/deployer EOA |
| Oracle adapters report truthful normalized prices | Chainlink + Pyth on Sepolia |
| Recovery assessments submitted honestly | Permissionless `submitAssessment`; on-chain validation gates |
| Governance owner does not execute malicious proposals | Founder EOA; 48h timelock when used |
| GBIT holder(s) honour allocation policy off-chain | 100% deployer until custody transfers |

### Protocol boundaries

| In scope (on-chain) | Out of scope (operational / future) |
|---------------------|-------------------------------------|
| Supply cap, sleeve state machine, oracle failover | GBIT allocation bucket enforcement |
| Fee BPS routing, reward claim-from-pool | Portfolio execution / rebalancing execution |
| Emergency pause gating per spec v1.0 | AssetVault custody |
| Governance allowlisted executor actions | DAO voting, upgradeable proxies |

### External dependencies

| Dependency | Usage | Sepolia status |
|------------|-------|----------------|
| Chainlink aggregators | Primary oracle | BTC/ETH/USDC registered; staleness on testnet documented |
| Pyth Network + Hermes | Backup oracle | Adapters deployed; cache refresh required operationally |
| OpenZeppelin Contracts 5.0.2 | Ownable, ERC20, SafeERC20, ReentrancyGuard | Pinned in `package.json` |
| Gnosis Safe (protocol) | Future ownership targets | Deployed, inactive (`0x5C1D…`, `0x1209…`) |

**Finding:** Architecture is coherent, modular, and matches documented V2 design. No structural defects identified.

---

## 2. Security Review

**Verdict: WARNING**

Centralization and Phase 1 operational posture generate **WARNING**-level category verdict. Individual findings classified below.

### Security findings register

| ID | Finding | Severity | Status |
|----|---------|----------|--------|
| S-01 | Deployer/founder EOA holds **100% GBIT** and **all Ownable admin roles** | **CRITICAL** | Accepted Phase 1; disclosed in custody docs |
| S-02 | Deployer key is **software wallet** (Hardhat-generated), not hardware | **CRITICAL** | ACTION REQUIRED before mainnet |
| S-03 | **No on-chain allocation bucket enforcement** — 500K/6M/3.5M is policy only | **IMPORTANT** | Documented; `TOKENOMICS_IMPLEMENTATION_AUDIT.md` |
| S-04 | `RewardsManagerV2.updateRewardBalance()` bypasses accrual formula | **IMPORTANT** | Owner discretion by design; audit scope item |
| S-05 | **No governance path** for `registerAssetFeed()` post-migration | **IMPORTANT** | Bootstrap before ownership transfer; documented |
| S-06 | **No governance path** for all `RewardsManagerV2` admin functions | **IMPORTANT** | Executor-owned; future allowlist gap |
| S-07 | Oracle **primary unhealthy** blocks recovery assessment (`PrimaryOracleUnhealthy`) | **IMPORTANT** | By design; mainnet feed ops critical |
| S-08 | Protocol Safes deployed but **inactive** — misrepresentation risk if marketed as active governance | **IMPORTANT** | LEGACY banners added in 46B.3A |
| S-09 | `RecoveryCoordinatorV2` assessment submission is **permissionless** | **LOW** | Gated by on-chain validation; no fund movement |
| S-10 | No upgradeable proxies / no timelock on ownership transfer (OZ5 single-step) | **LOW** | Documented migration procedure |
| S-11 | Token has **no transfer pause** | **LOW** | By design |
| S-12 | Pyth backup cache requires **operational Hermes refresh** | **LOW** | Validated in STEP 47/48 |

### Ownership model

| Element | Assessment |
|---------|------------|
| Pre-migration | Single deployer owns all modules — **full admin capture** |
| Post-migration (documented) | Guardian Safe → EC; Governance Safe → GovernanceV2; Executor → ops modules |
| GoldbitToken | Excluded from ownership migration — holder-based |
| Phase 1 policy | Ownership migration **deferred** until Phase 2 triggers |

### Emergency controls

| Control | Validated | Notes |
|---------|-----------|-------|
| `NORMAL → PAUSED → INCIDENT_REVIEW → NORMAL` | ✅ STEP 47/48 | Restored to NORMAL after probes |
| Production paths blocked during pause | ✅ | Oracle, rules, treasury distribution |
| Monitoring views during pause | ✅ | `getOracleHealth`, sleeve records, proposal views |
| `cancelProposal` during pause | ✅ Local + STEP 48 governance probe |

### Oracle failover design

| Property | Assessment |
|----------|------------|
| Staleness detection | ✅ Enforced in `_probeFeed` |
| Failover to backup | ✅ Validated BTC/ETH/USDC on Sepolia |
| `getPrimaryPrice` hard-rejects stale | ✅ USDC demonstrated |
| Deviation warning (dual healthy) | ✅ 500 BPS threshold |
| Testnet exception | Documented STEP 46A — not a protocol defect |

### Treasury controls

| Property | Assessment |
|----------|------------|
| Fixed BPS splits (40/25/15/10/10) | ✅ Immutable constants |
| `distributeFees` gated by emergency | ✅ STEP 48 |
| Wallet update gated by emergency + owner | ✅ |
| Receive() available during pause | ✅ By spec |

### Reward controls

| Property | Assessment |
|----------|------------|
| Claim requires pre-funded pool | ✅ STEP 48 |
| Registration owner-only | ✅ |
| Pause blocks claim | ✅ Local tests |
| Discretionary balance updates | ⚠️ IMPORTANT — trust owner |

### Custody architecture

| Element | Status |
|---------|--------|
| Structure provisioned (46B.4) | ✅ `token-custody.json` v1.2 |
| Addresses finalized | ❌ TBD placeholders |
| Allocation transfers (46B.5) | ❌ Pending — **ACTION REQUIRED pre-mainnet** |
| Phase 1 founder control model | ✅ Documented |

---

## 3. Tokenomics Review

**Verdict: WARNING**

| Item | On-chain status | Verdict |
|------|-----------------|---------|
| 10M supply cap | **IMPLEMENTED** — `MAX_SUPPLY`, single mint | **PASS** |
| Private allocation 500K | Documented only | **WARNING** |
| Ecosystem reserve 6M | Documented only | **WARNING** |
| Growth reserve 3.5M | Documented only | **WARNING** |
| Allocation invariant 500K+6M+3.5M=10M | Documented in `token-custody.json` | **PASS** (off-chain) |
| Loyalty rewards mechanism | **PARTIAL** — vesting window + claim flow | **PASS** |
| 5% annual accrual formula | View-only `calculateRewards()` | **WARNING** |
| Release controls | No protocol-wide release cap | **WARNING** |
| Custody model | Phase 1 founder; transfers pending | **ACTION REQUIRED** |

### Key tokenomics distinction (audit disclosure)

**Portfolio allocation** (`AllocationEngineV2`: gold/sovereign/usdc/crypto/metals BPS) is **on-chain enforced** for rebalance planning.

**Supply allocation** (500K / 6M / 3.5M GBIT buckets) is **not on-chain enforced** — operational custody discipline only (Option A+ model per `TOKENOMICS_IMPLEMENTATION_AUDIT.md`).

### Reward mechanisms

| Mechanism | Enforced | Notes |
|-----------|----------|-------|
| Max reward duration (5 years) | ✅ | `MAX_REWARD_DURATION` |
| Claim from pool | ✅ | STEP 48 validated |
| Accrual rate 5% annual | ⚠️ View only | `updateRewardBalance` overrides |
| Ecosystem reserve pre-funding | ❌ | Manual transfers required |

---

## 4. Operational Readiness

**Verdict: WARNING**

### Deployment framework

| Asset | Status |
|-------|--------|
| `deploy-sepolia-v2.js` | ✅ Used successfully STEP 45 |
| `transfer-ownership-v2.js` | ✅ Ready; not executed |
| `register-and-validate-feeds-sepolia-v2.js` | ✅ STEP 46 |
| Manifests (`addresses.json`, `feeds.manifest.json`, `token-custody.json`) | ✅ Maintained |
| CREATE2 / nonce prediction for immutable links | ✅ Validated |

### Runbooks

| Document | Status |
|----------|--------|
| `SEPOLIA_DEPLOYMENT_SEQUENCE.md` v1.1 | ✅ Phase 1 aligned |
| `GUARDIAN_INCIDENT_RESPONSE.md` | ✅ LEGACY Phase 2 banner |
| `GOVERNANCE_OPERATIONS.md` | ✅ LEGACY Phase 2 banner |
| `SEPOLIA_ROLLBACK_PLAN.md` | ✅ Available |
| `FEED_CONFIGURATION_CHECKLIST.md` | ✅ Available |
| Custody runbooks (`TOKEN_TRANSFER_EXECUTION_PLAN.md`, etc.) | ✅ Phase 1 revised |

### Validation scripts

| Script | Purpose | Status |
|--------|---------|--------|
| `validate:ownership-v2` | Pre/post migration | ✅ |
| `validate:token-custody` | Custody phases | ✅ |
| `validate:protocol-sepolia-v2` | STEP 47 | ✅ |
| `validate:e2e-sepolia-v2` | STEP 48 | ✅ |
| `validate:deployment-readiness` | Pre-deploy checks | ✅ |

### Monitoring requirements

| Requirement | Status |
|-------------|--------|
| Emergency state monitoring | ⚠️ Manual — no automated alerting wired |
| Oracle health / staleness alerts | ⚠️ Manual — Hermes refresh operational |
| Sleeve state monitoring | ⚠️ Manual |
| Treasury balance monitoring | ⚠️ Manual |
| Safe transaction monitoring | N/A Phase 1 (inactive Safes) |
| On-chain event indexing | ❌ Not implemented in repo |

**ACTION REQUIRED:** Define production monitoring stack before mainnet (Datadog/alerts, Defender, or equivalent).

### Incident procedures

| Procedure | Status |
|-----------|--------|
| Emergency pause runbook | ✅ `GUARDIAN_INCIDENT_RESPONSE.md` |
| Incident review → resume | ✅ Validated STEP 47/48 |
| Rollback plan | ✅ `SEPOLIA_ROLLBACK_PLAN.md` |
| Custody incident / key compromise | ⚠️ Documented; not drill-tested on Sepolia |

### Operational gaps

| Gap | Severity |
|-----|----------|
| No Etherscan verification script | IMPORTANT |
| Contracts unverified on Sepolia (`ETHERSCAN_API_KEY` unset per STEP 45) | IMPORTANT |
| No production monitoring automation | IMPORTANT |
| Software deployer key | CRITICAL (mainnet) |
| Mid-deploy failure requires full redeploy | LOW |

---

## 5. Audit Readiness

**Verdict: PASS**

### Ready for external audit (smart-contract scope)

| Item | Ready? |
|------|--------|
| V2 contract source (Solidity 0.8.20) | ✅ |
| 264 passing unit/integration tests | ✅ |
| Sepolia deployment addresses | ✅ `deployments/sepolia-v2/addresses.json` |
| STEP 47/48 validation reports + snapshots | ✅ |
| Architecture / authority documentation | ✅ `docs/governance/` |
| Emergency integration spec adherence | ✅ Validated |
| Oracle failover behaviour | ✅ Validated (+ testnet exception doc) |
| Known centralization disclosures | ✅ Phase 1 docs |
| Out-of-scope clarity (V1, AssetVault) | ✅ |

### Recommended before audit engagement

| # | Item | Priority |
|---|------|----------|
| A-01 | **Freeze audit scope** — tag commit; list in-scope contracts | HIGH |
| A-02 | **Etherscan verification** — all 10 contracts + adapters | HIGH |
| A-03 | **Custody narrative** — complete STEP 46B.5 or explicit auditor disclosure of 100% deployer hold | HIGH |
| A-04 | **Hardware wallet migration** for deployer/custody wallets | HIGH |
| A-05 | **Audit brief** — Phase 1 trust model, known limitations, tokenomics Option A+ | HIGH |
| A-06 | **Scope diagram** — module dependencies (from Section 1) | MEDIUM |
| A-07 | **Formal test coverage report** — `npm run coverage` | MEDIUM |
| A-08 | **Third-party dependency manifest** — OZ 5.0.2, compiler version | MEDIUM |

### May defer until pre-mainnet

| Item | Rationale |
|------|-----------|
| Ownership migration to protocol Safes | Phase 2; not required for contract logic audit |
| XAU/XAG feed registration | Mainnet feed availability |
| Production monitoring automation | Operational; post-audit |
| Governance committee activation | Phase 2 |
| Full 7-day recovery timer live validation | Covered by local tests |
| Mainnet adapter addresses | Environment-specific |

---

## 6. Risk Register

**Verdict: PASS** (register complete)

### Technical risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| T-01 | Oracle primary stale on mainnet | Medium | High | Backup failover; ops refresh; monitoring |
| T-02 | Both oracles unavailable | Low | Critical | `ALL_ORACLES_UNAVAILABLE` halt; runbook |
| T-03 | Recovery assessment griefing | Low | Low | Validation gates; no fund movement |
| T-04 | Governance executor allowlist gap (rewards/oracle register) | Medium | High | Pre-migration bootstrap; future governance actions |
| T-05 | Immutable mis-wiring on redeploy | Low | Critical | Nonce-sequential deploy; validation scripts |
| T-06 | Sleeve stuck in RECOVERY_MONITOR | Low | Medium | Coordinator + rules path validated; 7-day timer |

### Operational risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| O-01 | Deployer key compromise | Low | Critical | Hardware wallet; key segregation |
| O-02 | Pyth cache not refreshed | Medium | High | Hermes automation; alerts |
| O-03 | Wrong proposal actions at execute | Low | High | Hash binding; peer review |
| O-04 | Etherscan unverified code | High | Medium | Verify before audit/mainnet |
| O-05 | Operator cites outdated docs | Medium | Medium | 46B.3A remediation complete; single canonical index |
| O-06 | Insufficient Sepolia ETH for probes | Low | Low | `fund:deployer` script |

### Governance risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| G-01 | Founder single-point control (Phase 1) | High | High | Disclosed; Phase 2 migration path |
| G-02 | Protocol Safes misrepresented as active | Medium | High | LEGACY banners; investor materials |
| G-03 | Timelock bypass perception | Low | Low | On-chain 48h enforced |
| G-04 | Guardian/Governance signer collusion (Phase 2) | Low | Critical | ≤1 signer overlap policy |
| G-05 | No independent governance committee | High | Medium | Phase 1 explicit in all canonical docs |

### Custody risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| C-01 | 100% GBIT in single software wallet | High | Critical | STEP 46B.5 transfers; hardware wallets |
| C-02 | No on-chain bucket caps | High | High | Allocation register; auditor disclosure |
| C-03 | Treasury `growthWallet` vs Growth Reserve naming confusion | Medium | Medium | Documented separation in custody docs |
| C-04 | Delayed custody transfers | Medium | High | Pre-mainnet deadline; 46B.4B deferral now complete |
| C-05 | Custody addresses still TBD | High | High | Finalize before 46B.5 |

### External dependency risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|------------|--------|------------|
| E-01 | Chainlink feed deprecation / misconfiguration | Low | High | Backup Pyth; governance feed updates |
| E-02 | Pyth Hermes API outage | Medium | Medium | Cached adapter; retry procedures |
| E-03 | Sepolia testnet unreliability | High | Low | Testnet exception docs; mainnet diff |
| E-04 | OpenZeppelin dependency CVE | Low | High | Pinned version; monitor advisories |
| E-05 | Safe contract upgrade (protocol Safes) | Low | Medium | Pin deployment; verify on Etherscan |

---

## Category Summary

| # | Category | Verdict | Primary rationale |
|---|----------|---------|-------------------|
| 1 | Architecture Review | **PASS** | Coherent V2 modular design; dependencies verified |
| 2 | Security Review | **WARNING** | CRITICAL centralization accepted Phase 1; no protocol logic defects |
| 3 | Tokenomics Review | **WARNING** | Supply cap enforced; allocation buckets documented only |
| 4 | Operational Readiness | **WARNING** | Strong scripts/runbooks; monitoring + Etherscan gaps |
| 5 | Audit Readiness | **PASS** | Scope, tests, validation, docs sufficient to begin package prep |
| 6 | Risk Register | **PASS** | Risks identified and classified |

---

## Pre-Audit Action Register

| Priority | Action | Owner | Blocks STEP 50? |
|----------|--------|-------|-----------------|
| HIGH | Freeze in-scope contract list + git tag for auditors | Engineering | No |
| HIGH | Prepare audit brief (Phase 1 model, tokenomics Option A+) | Engineering/Legal | No |
| HIGH | Etherscan verify Sepolia contracts | Engineering | No |
| HIGH | Finalize custody wallet addresses (hardware) | Operator | No — parallel |
| HIGH | Execute STEP 46B.5 allocation transfers OR document deferral in audit brief | Operator | No — must disclose |
| MEDIUM | Run `npm run coverage`; attach to package | Engineering | No |
| MEDIUM | Production monitoring plan (pre-mainnet) | Operations | No |
| LOW | Register XAU/XAG when mainnet feeds available | Engineering | No |

---

## Final Determination

# A — Ready for STEP 50 Audit Package Preparation

### Rationale

STEP 47 and STEP 48 demonstrate **protocol behaviour is validated** on the live Sepolia deployment. The codebase has **264 passing tests**, comprehensive **governance and custody documentation**, and **no unresolved critical protocol defects**. Security and tokenomics **WARNING** findings reflect **documented Phase 1 founder-control trade-offs**, not undiscovered logic failures.

STEP 50 should **assemble the auditor-facing package** while completing the **Pre-Audit Action Register** in parallel — particularly Etherscan verification, scope freeze, audit brief, and custody disclosure (transfers or explicit 100% deployer statement).

### Not recommended

Delaying STEP 50 until **ownership migration** or **full multisig governance activation** — these are Phase 2 operational milestones, not prerequisites for smart-contract audit scope definition.

### Conditions for mainnet (post-audit)

1. Complete custody transfers (46B.5) to hardware-wallet addresses  
2. Migrate deployer/admin keys off software wallet  
3. Etherscan verification on target network  
4. Production monitoring and incident drills  
5. Address auditor findings from STEP 50 engagement  

---

## References

| Document | Purpose |
|----------|---------|
| `STEP47_PROTOCOL_VALIDATION_REPORT.md` | Module validation |
| `STEP48_END_TO_END_VALIDATION_REPORT.md` | E2E lifecycle |
| `STEP46B4B_DEFERRAL_REVIEW.md` | Custody deferral rationale |
| `TOKENOMICS_IMPLEMENTATION_AUDIT.md` | Tokenomics enforced vs documented |
| `CURRENT_WALLET_OWNERSHIP_REPORT.md` | Wallet/control state |
| `deployments/sepolia-v2/addresses.json` | Deployment manifest |
| `deployments/sepolia-v2/token-custody.json` | Custody structure |
| `docs/governance/` | Authority, custody, multisig specs |
| `docs/runbooks/` | Operational procedures |

---

*Read-only review. No contracts, documentation, on-chain state, or deployments modified.*
