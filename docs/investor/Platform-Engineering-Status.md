# Goldbit Platform — Engineering Status

**Document:** Platform build summary — completed work and remaining work  
**Repository:** `goldbit-platform` (smart contracts, tests, deployment tooling)  
**Version:** 1.2  
**Date:** 4 July 2026  
**Author:** Ali Niazi, Founder  
**Audience:** Investors · technical diligence · counsel · internal planning  

**Disclaimer:** Technical status report only. Not legal advice. Not an investment offer. Not FCA approval. Testnet only unless stated otherwise.

---

## Executive summary

Goldbit’s **core protocol logic and 10/10 blueprint infrastructure are built, tested, and deployed on Ethereum Sepolia testnet**. The V2 contract stack covers risk rules, recovery, allocation planning, treasury fee routing, rewards, governance, and emergency pause. The **blueprint add-on** proves corporate fee routing (Door B stub + Door C vesting factory). **312 automated tests pass.**

What is **not** built: mainnet deployment, on-chain asset custody, trade execution, fiat rails, external security audit, production monitoring, and a live UK consumer product. The public landing page is **not wired** to Sepolia contracts — it uses illustrative simulations for charts and scenarios.

**Bottom line:** Strong **prototype and testnet validation** including **Three Doors architecture proof**; **not mainnet-ready** and **not a live regulated product**. Engineering checklist items for testnet readiness are largely complete; regulatory perimeter, audit, and any authorisation (if required) remain open.

---

## At a glance

| Area | Status |
|------|--------|
| Smart contracts (V2 stack) | **Built** — deployed Sepolia 19 June 2026 |
| Blueprint infrastructure (10/10) | **Built** — deployed Sepolia 4 July 2026 |
| Automated test suite | **312 passing** |
| Sepolia protocol validation (STEP 47) | **PASS** (oracle warning for XAU/XAG feeds — expected on Sepolia) |
| Sepolia end-to-end validation (STEP 48) | **PASS** — all 7 categories |
| Blueprint Sepolia validation | **PASS** — live deposit probe optional |
| Three Doors architecture spec | **Locked** — `Goldbit_10_10_Blueprint.md` v1.0 |
| FCA / regulatory readiness docs | **Advanced** — perimeter, audit, and any authorisation (if required) remain open |
| Recovery rule vs landing page / backtest | **Aligned** (hurdle-based recovery, June 2026) |
| Sepolia Etherscan verification | **Complete** — 14/14 (10 core + 4 blueprint) |
| Mainnet | **Not deployed** |
| External smart-contract audit | **Not completed** — package ready (STEP 50/51) |
| Asset custody / trade execution on-chain | **Not built** |
| Ownership transfer to multisig | **Optional — not done** |
| Landing page live deploy (latest addresses) | **Pending Netlify redeploy** |
| UK Ltd / FCA authorisation | **Goldbit Ltd 17298438** · PASS submitted · authorisation not obtained |

---

## 1. What is already built

### 1.1 Smart contracts — V2 protocol (live on Sepolia)

Ten core modules are deployed and linked on Sepolia testnet (chain ID **11155111**).

| Module | Purpose | Built? |
|--------|---------|--------|
| **GoldbitToken** | ERC-20 GBIT; 10M max supply; no further mint | Yes |
| **EmergencyController** | Global protocol pause (`NORMAL` / `PAUSED` / `INCIDENT_REVIEW`) | Yes |
| **OracleManagerV2** | Price feeds with Chainlink + Pyth failover | Yes |
| **RulesEngineV2** | Per-sleeve peak tracking, 7% drawdown trigger, safety exit states | Yes |
| **RecoveryCoordinatorV2** | Hurdle-based recovery gate (price must clear reentry hurdle) | Yes |
| **AllocationEngineV2** | Target weights 25/25/25/15/10; rebalance **plan** only (deltas) | Yes |
| **TreasuryManagerV2** | Splits protocol fees to ops / dev / emergency / insurance / growth | Yes |
| **RewardsManagerV2** | Loyalty accrual and claims from pre-funded GBIT pool | Yes |
| **GovernanceV2** | Founder proposals with 48-hour timelock | Yes |
| **GovernanceExecutorV2** | Allowlisted execution of governance actions on modules | Yes |

**Sepolia contract addresses (19 June 2026 redeploy)**

| Contract | Address |
|----------|---------|
| GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |
| EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` |
| AllocationEngineV2 | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` |
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| RewardsManagerV2 | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` |
| GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` |
| GovernanceExecutorV2 | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` |

Explorer: https://sepolia.etherscan.io/

---

### 1.2 Blueprint infrastructure (10/10 — live on Sepolia)

Four add-on modules prove **Three Doors** fee routing and grant infrastructure. **Not a live UK consumer product.**

| Module | Purpose | Address |
|--------|---------|---------|
| **FeeCollector** | 50 BPS corporate fee → TreasuryManagerV2 | `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` |
| **SepoliaDemoStablecoin** | Mock ERC20 for stub demo only | `0x2259d81D323892d45780718392b9F9f960623677` |
| **ClientPoolLedgerStub** | Door B units ledger (net after deposit fee) | `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053` |
| **VestingFactory** | Door C grant vaults (≤3.5M GBIT cap; **0 grants**) | `0xD5C9fD1bAE686a2A97A4696D74b3EB860f4A431E` |

**Canonical spec:** `docs/regulatory/Goldbit_10_10_Blueprint.md`  
**Manifest:** `deployments/sepolia-v2/blueprint-addresses.json`  
**Validate:** `npm run validate:blueprint-sepolia`

---

### 1.3 Risk rules and mandate alignment

| Rule | On-chain (Sepolia) | Landing / backtest |
|------|-------------------|-------------------|
| Mandate weights 25 / 25 / 25 / 15 / 10 | `AllocationEngineV2` defaults | `goldbitMandate.ts` / backtest policy |
| 7% sleeve drawdown → safety exit | `RulesEngineV2` (`MAX_DRAWDOWN_BPS = 700`) | `DRAWDOWN_TRIGGER_THRESHOLD: 0.07` |
| Recovery when price clears reentry hurdle | `RecoveryCoordinatorV2` + `RulesEngineV2` | Backtest hurdle logic |
| Modelled fees 0.8% / 0.5% | **Off-chain illustration only** | Backtest / site copy |

Mandate math and the 7% safety rule **match** between contracts and the public story. Chart friction fees are **educational models**, not on-chain charges.

---

### 1.4 What the contracts deliberately do **not** do

| Capability | Status |
|------------|--------|
| Hold user fiat (GBP / USD) | **No** |
| Custody portfolio assets (gold, BTC, bonds) on-chain | **No** — no live `AssetVault` on Sepolia |
| Execute trades or rebalances | **No** — plans only |
| Accept retail deposits | **No** |
| Mint GBIT after deployment | **No** |

---

### 1.5 Testing and quality assurance

| Item | Detail |
|------|--------|
| Test framework | Hardhat + ethers.js |
| Unit tests | Per-module coverage (token, rules, oracle, treasury, governance, rewards, recovery) |
| Integration tests | V1 and V2 flow suites (emergency, allocation, treasury, rewards, governance, global pause) |
| Time-warp tests | Protocol timing edge cases |
| **Current result** | **312 tests passing** |
| Code coverage tooling | `hardhat coverage` available |
| Gas reporting | `hardhat-gas-reporter` configured |

---

### 1.6 Deployment and operations tooling

| Script / capability | Purpose |
|--------------------|---------|
| `deploy:sepolia-v2` | Full V2 stack deploy to Sepolia |
| `register:feeds-sepolia-v2` | Oracle feed registration and validation |
| `validate:protocol-sepolia-v2` | STEP 47 protocol checks |
| `validate:e2e-sepolia-v2` | STEP 48 end-to-end validation |
| `validate:token-custody` | GBIT custody bucket checks |
| `ownership:transfer-v2` | Optional multisig ownership migration |
| `provision:guardian-safe` / `provision:governance-safe` | Gnosis Safe setup (future use) |
| `deploy:blueprint-sepolia` | Blueprint modules (FeeCollector, Stub, VestingFactory) |
| `validate:blueprint-demo` | Local £10k fee maths proof |
| `validate:blueprint-sepolia` | On-chain blueprint validation (+ optional live demo) |
| `validate:readiness-a-z` | Master local + Sepolia readiness script |
| `verify:sepolia-v2` | Etherscan verify core V2 stack |
| `verify:blueprint-sepolia` | Etherscan verify blueprint modules |
| `sync:goldbit-documents` | Sync docs to Goldbit-Documents investor pack |
| Deploy manifests | `deployments/sepolia-v2/addresses.json`, `blueprint-addresses.json` |

---

### 1.7 Documentation (in `goldbit-platform` repo)

| Category | Examples |
|----------|----------|
| Regulatory | PASS pack, UK readiness, **10/10 Blueprint**, launch readiness register, operations reference |
| Governance | Authority matrix, custody plans, multisig specs, ownership targets |
| Runbooks | Sepolia deployment sequence, rollback, incident response |
| Reviews | Oracle bootstrap, governance security, token custody |

---

### 1.8 Landing page (`Goldbit-Landing-Page` — separate repo)

| Item | Status |
|------|--------|
| Public site | https://goldbitlandingpage.netlify.app |
| Mandate, 7% rule, recovery copy | Updated locally (June 2026) |
| Sepolia addresses in code | Updated locally to 19 June redeploy |
| Backtest chart | Precomputed JSON simulation — **not live chain data** |
| NAV / scenario widgets | Illustrative — **not connected to Sepolia** |
| Netlify redeploy with latest code | **Pending** |

---

### 1.9 Governance and custody (Phase 1 — current)

| Item | Status |
|------|--------|
| Protocol control | Founder deployer EOA (`onlyOwner`) |
| Gnosis Safes on Sepolia | Deployed — **inactive** (future migration) |
| GBIT on testnet | ~100% founder-controlled |
| DAO / token voting | **Not implemented** (storage reserved) |
| 48-hour governance timelock | **Active on-chain** |

---

## 2. What still needs doing

### 2.1 Engineering — before mainnet

| Priority | Work item | Why it matters |
|----------|-----------|----------------|
| **Critical** | External smart-contract security audit + remediation | Required for credible mainnet and investor/regulator diligence |
| **Critical** | Mainnet deployment planning (only after audit) | No production network today |
| **High** | Production monitoring and alerting | Incident detection on live chain |
| **High** | Hardware wallet / custody segregation | Founder EOA is not production custody |
| **High** | Optional ownership transfer to multisig | Reduces single-key risk |
| **Medium** | On-chain contract verification (Etherscan) | **Done** (2026-06-28) |
| **Medium** | Oracle feed completeness on target network | XAU/XAG unavailable on Sepolia — revisit for mainnet |
| **Future** | `AssetVault` module | On-chain custody — **not in live stack** |
| **Future** | Trade / rebalance execution layer | Contracts emit plans only today |
| **Future** | Portfolio manager / analytics / monitoring engines | Reserved extension points — not built |
| **Future** | DAO governance, staking, referral rewards | Reserved — not built |
| **Future** | Fiat on-ramp / off-ramp | Outside current protocol scope |

---

### 2.2 Product and website

| Work item | Status |
|-----------|--------|
| Netlify redeploy (latest Sepolia addresses + unified recovery copy) | Pending |
| Live wallet connect to Sepolia (if ever offered) | Not built |
| Consumer onboarding / KYC | Not built |
| Revenue-generating live product | Not built |

---

### 2.3 Regulatory and corporate (not coding — but blocks launch)

| Work item | Status |
|-----------|--------|
| Goldbit Ltd incorporation | **Complete** — Companies House **17298438** |
| UK crypto regulatory counsel | Not engaged |
| FCA PASS submission | **Submitted** (June 2026) |
| FSMA gateway application (if in scope) | Window: 30 Sep 2026 – 28 Feb 2027 |
| AML / SM&CR / compliance operations | Not built |
| Consumer disclosures and financial promotions review | Not completed |

---

### 2.4 Funding-dependent work

These items require capital (typical range **£250k–£500k** pre-seed) before credible progress:

- External audit (£40k–£120k+)
- UK legal and regulatory (£25k–£100k+)
- Compliance hires or fractional roles
- 12-month founder and ops runway
- Mainnet deploy and post-audit engineering

---

## 3. Engineering roadmap (suggested order)

| Phase | Focus | Depends on |
|-------|-------|------------|
| **A — Now** | UK Ltd · PASS pack · landing page redeploy · bootstrap funding | Founder time / small friends-and-family |
| **B — Pre-seed** | Counsel · audit engagement · monitoring design · custody migration plan | Investor equity (company, not GBIT sale) |
| **C — Post-audit** | Remediation · mainnet deploy · hardened operations | Audit pass + fixes |
| **D — Authorisation path** | Gateway prep · compliance systems · narrow product scope | Legal perimeter + funding |
| **E — Consumer launch** | Only after internal mandatory gates | Audit · custody · monitoring · legal sign-off |

**No UK retail consumer offering** until audit, custody, monitoring, and legal review are complete.

---

## 4. Validation record (testnet)

| Check | Result | Notes |
|-------|--------|-------|
| Automated tests | **312 passing** | Local Hardhat suite |
| STEP 47 protocol validate | **PASS** | Oracle WARNING for gold/silver on Sepolia — expected |
| STEP 48 e2e validate | **PASS** | All 7 categories (2026-06-28) |
| Blueprint Sepolia validate | **PASS** | Fee routing + live deposit probe (2026-07-04) |
| Etherscan verification | **14/14** | 10 core + 4 blueprint |
| FCA readiness checklist | **Docs advanced** | Perimeter, audit, authorisation if required — open |
| External audit | **Not performed** | Testnet validation ≠ mainnet safety proof |
| Ownership transfer to multisig | **Not done** | Optional |

---

## 5. Honesty statements

- **No FCA approval** sought or obtained
- **No mainnet deployment**
- **No external security audit completed**
- **No user asset custody** on-chain today
- **No guaranteed returns** — backtest is illustrative history only
- **GBIT is not backed** by physical portfolio assets
- **Phase 1 is founder-controlled** — not decentralised
- **STEP numbers** are internal engineering labels — not FCA PASS

---

## 6. Repository map (quick reference)

| Path | Contents |
|------|----------|
| `contracts/` | V1 + V2 Solidity modules, interfaces, adapters, mocks |
| `test/` | Unit, integration, and time-warp test suites |
| `scripts/deploy/` | Local and Sepolia deployment |
| `scripts/validation/` | Protocol and e2e validation runners |
| `scripts/operator/` | Feeds, Safe provisioning, verification |
| `deployments/sepolia-v2/` | Address manifest and deployment metadata |
| `docs/` | Regulatory, governance, runbooks, reviews |

---

**Ali Niazi** · Founder, Goldbit · gulf947@googlemail.com · 07886 615071

*Technical summary for diligence. Confirm regulatory and investment decisions with qualified UK advisers.*
