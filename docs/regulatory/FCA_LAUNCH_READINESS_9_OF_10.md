# Goldbit — Launch Readiness Register (Engineering Advanced; Regulatory Path Open)

**Version:** 1.1  
**Date:** 11 July 2026  
**Owner:** Ali Niazi, Founder — Goldbit Ltd (CH **17298438**)  
**Purpose:** Single checklist of engineering and documentation preparation; live UK consumer activity requires counsel confirmation of perimeter and — if in scope — authorisation plus partners.  
**Disclaimer:** Operational readiness register. Not legal advice. Not FCA approval. Not an investment offer.

---

## Executive summary

Engineering and documentation for a possible future UK offering are advanced. Live UK consumer activity requires counsel confirmation of perimeter, and — if in scope — authorisation plus partners. No wealth product is live.

| Readiness | Status |
|-----------|--------|
| **Steps 1–9 (engineering/docs)** | **Prepared** (see matrix below) |
| **Step 10 (live UK)** | **Open** — counsel perimeter, partners, and any authorisation if required; not in Goldbit’s unilateral control |
| **Sepolia** | Core V2 + Blueprint modules deployed, validated, Etherscan verified |
| **UK retail today** | **None** — no FCA authorisation, no live banking, no consumer on-boarding |

**Investor one-liner:**

> Three separate doors: **company shares** for equity, **Goldbit Units** for the future app, **GBIT grants** for partners. Corporate fee **0.5% in and out** routes to treasury — **proven on Sepolia**. Infrastructure is built and documented; **live UK consumer offering is not available** — counsel perimeter, audit, and commercial gates remain.

---

## The 10-step ladder

```text
[1] Corporate entity          ██████████ 100%  Goldbit Ltd · CH 17298438
[2] Architecture locked       ██████████ 100%  Three Doors + 10/10 Blueprint v1.0
[3] Core protocol Sepolia     ██████████ 100%  10 V2 modules · STEP 47/48 PASS
[4] Blueprint Sepolia         ██████████ 100%  FeeCollector · Stub · VestingFactory
[5] Tests & validation          ██████████ 100%  312 tests · blueprint + protocol scripts
[6] Etherscan transparency    ██████████ 100%  14/14 contracts verified
[7] Investor / FCA doc pack   ██████████ 100%  Goldbit-Documents synced
[8] Cash-out & liquidity design ████████ 100%  Architecture + runbooks (Door B policy)
[9] Audit engagement package  ██████████ 100%  STEP 50/51 ready · engagement = post-funding
[10] Live UK path (counsel + permissions if required) ░░░░░░░░░░  OPEN — NOT A RUBBER STAMP
```

**Step 10 cannot be completed unilaterally — it depends on counsel perimeter confirmation, partners, and any permissions that may be required (Goldbit may also remain outside the perimeter).**

---

## Step 1 — Corporate entity & Door A (Equity)

| Item | Status | Evidence |
|------|--------|----------|
| UK company registered | ✅ | Goldbit Ltd · Companies House **17298438** |
| Equity instrument defined | ✅ | **Ordinary shares** — not GBIT, not Units |
| Fundraise terms documented | ✅ | **£2,500,000 for 5%** — SHA / cap table (SeedLegals or equivalent) |
| Financial promotion boundary | ✅ | Blueprint + PASS pack — counsel review recommended before broad send |

**Door A exit:** Off-chain only — secondary, M&A, IPO, buyback. **No on-chain equity token.**

---

## Step 2 — Architecture locked (Three Doors)

| Door | Instrument | Exit / liquidity | On-chain today |
|------|------------|------------------|----------------|
| **A — Equity** | Ordinary shares in Goldbit Ltd | Off-chain SHA / cap table | N/A |
| **B — Client** | Goldbit Units (future app) | Safeguarding partners + pool policy (design) | `ClientPoolLedgerStub` + `FeeCollector` (Sepolia) |
| **C — GBIT grant** | Fixed GBIT from growth reserve (≤3.5M) | Vesting + **open market only** | `VestingFactory` (Sepolia, **0 grants**) |

**Canonical spec:** `docs/regulatory/Goldbit_10_10_Blueprint.md` (v1.0 Pre-Implementation Lock)

**Explicit exclusions (regulatory safety):**
- No GBIT mint on client deposit  
- No USDC/GBP protocol buyback of GBIT  
- No conflation of equity with token grants  

---

## Step 3 — Core protocol (Sepolia V2)

| Module | Address | Verified |
|--------|---------|----------|
| GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` | ✅ |
| EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` | ✅ |
| OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` | ✅ |
| RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` | ✅ |
| RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` | ✅ |
| AllocationEngineV2 | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` | ✅ |
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` | ✅ |
| RewardsManagerV2 | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` | ✅ |
| GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` | ✅ |
| GovernanceExecutorV2 | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` | ✅ |

**Validation:** STEP 47 protocol PASS · STEP 48 e2e PASS  
**Manifest:** `deployments/sepolia-v2/addresses.json`

---

## Step 4 — Blueprint infrastructure (Sepolia)

| Module | Address | Purpose |
|--------|---------|---------|
| FeeCollector | `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` | 50 BPS corporate fee → TreasuryManagerV2 |
| SepoliaDemoStablecoin | `0x2259d81D323892d45780718392b9F9f960623677` | Mock stablecoin for stub demo only |
| ClientPoolLedgerStub | `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053` | Door B units ledger prototype |
| VestingFactory | `0xD5C9fD1bAE686a2A97A4696D74b3EB860f4A431E` | Door C grant vault factory (cap enforced) |

**Deploy:** `npm run deploy:blueprint-sepolia`  
**Validate:** `npm run validate:blueprint-sepolia` (optional `BLUEPRINT_LIVE_DEMO=1`)  
**Manifest:** `deployments/sepolia-v2/blueprint-addresses.json`

**Fee proof ( £10k notional ):**
- Deposit 50 BPS → £50 to treasury  
- Withdraw 50 BPS on net → £49.75  
- Round-trip on net units → **£99.75** (not £100 — honest maths documented in blueprint)

---

## Step 5 — Tests & automated validation

| Check | Command | Expected |
|-------|---------|----------|
| Full test suite | `npm test` | **312 passing** |
| Blueprint local demo | `npm run validate:blueprint-demo` | PASS |
| Blueprint Sepolia | `npm run validate:blueprint-sepolia` | PASS |
| Protocol Sepolia | `npm run validate:protocol-sepolia-v2` | PASS |
| E2E Sepolia | `npm run validate:e2e-sepolia-v2` | PASS |

**New test coverage:** `test/fees/`, `test/stub/`, `test/vesting/`, `test/blueprint/`

---

## Step 6 — Etherscan transparency

| Stack | Contracts | Status |
|-------|-----------|--------|
| Core V2 | 10 | ✅ Verified (`npm run verify:sepolia-v2`) |
| Blueprint | 4 | ✅ Verified (`npm run verify:blueprint-sepolia`) |
| **Total** | **14** | **Public source on Sepolia Etherscan** |

Explorer hub: https://sepolia.etherscan.io/

---

## Step 7 — Investor & FCA document pack

**Canonical share location:** `/Users/ALI/Downloads/Goldbit-Documents/`

| Folder | Contents | Audience |
|--------|----------|----------|
| `04-FCA-PASS-Pack/` | PASS application, FSMA plan, architectural summary, **10/10 Blueprint**, **this checklist** | FCA · counsel |
| `05-Operational-Letters/` | Parts 01–07 including **Cash-Out & Liquidity** | Investors · diligence |
| `06-Platform-Engineering/` | Platform engineering status (updated July 2026) | Technical DD |
| `07-Networking-Events/` | One-pager (Three Doors + Sepolia proof) | Events · angels |
| `08-Investor-Data-Room/` | Audit package, live validation, DD summary | Post-meeting send |

**Sync command:** `npm run sync:goldbit-documents`  
**PDF regeneration:** `cd Goldbit-Documents && python3 export-all-pdfs.py`

---

## Step 8 — Cash-out & liquidity design (Door B)

| Document | Status |
|----------|--------|
| `Goldbit_10_10_Blueprint.md` — Door B policy | ✅ Locked |
| `Part-07-Cash-Out-Exit-and-Liquidity.md` | ✅ Updated |
| `LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md` | ✅ Complete |
| `REDEMPTION_OPERATIONS_RUNBOOK.md` | ✅ Complete |

**Design targets (not live promises):**
- Instant buffer ~25% where pool depth allows  
- Full withdrawal SLA 24h (safeguarding partner TBD)  
- Corporate 50+50 BPS separate from pool friction (~0.5%/0.8% simulation)

**Live UK banking / safeguarding:** Step 10 dependency — partners not contracted yet.

---

## Step 9 — External audit engagement package

| Item | Status | Notes |
|------|--------|-------|
| Audit scope document | ✅ | STEP 50 audit package |
| Threat model | ✅ | `AUDIT_THREAT_MODEL.md` |
| Deployment evidence | ✅ | Sepolia manifests + validation reports |
| Tokenomics disclosure | ✅ | Three Doors reconciliation in blueprint |
| **Audit firm engaged** | ⏳ Post-funding | Package **ready to send Day 1 after equity close** |

Audit is **not** step 10 — it is a **funding-gated parallel track** that does not block FCA prep documentation. Mainnet deploy remains **post-audit**.

---

## Step 10 — Live UK path (counsel, partners, permissions if required)

**This is the only step not completable unilaterally.**

| Requirement | Current state | Owner if live path proceeds |
|-------------|---------------|-----------------------------|
| PASS pre-application | ✅ Submitted June 2026 | — |
| FSMA crypto gateway application (if in scope) | ⏳ Window **30 September 2026 – 28 February 2027** | Legal + compliance |
| FCA authorisation decision (if required) | ❌ Not obtained | FCA |
| Safeguarding / EMI / banking partner (if required) | ❌ Not contracted | Ops + legal |
| Consumer on-boarding + KYC/AML ops | ❌ Not built | Compliance |
| Live Door B app (GBP rails) | ❌ Not live | Product + engineering |
| Financial promotions sign-off | ⏳ Counsel review | Legal |

**What would turn Step 10 green (if counsel confirms a live UK path):**
1. Counsel perimeter decision (stay outside **or** pursue permissions)  
2. If in scope: any required authorisation obtained  
3. Safeguarding / client money arrangements operational (if required)  
4. Audit complete + remediation (for mainnet, if in scope)  
5. Consumer disclosures and promotions approved  
6. Monitoring, incident response, and SM&CR roles in place (if applicable)  

**Until any live UK path:** Sepolia prototype only · no UK retail · no guaranteed returns · not FCA-authorised.

---

## FCA timeline reference

| Milestone | Date |
|-----------|------|
| PASS submitted | June 2026 |
| FSMA gateway window opens | 30 September 2026 |
| Gateway window closes | 28 February 2027 |
| Regime live (indicative) | 25 October 2027 |

Innovation Pathways / Sandbox for new crypto applications: **not available** — PASS + gateway route documented in FCA pack.

---

## Validation commands (single runbook)

```bash
# Local
npm test
npm run validate:blueprint-demo

# Sepolia (requires .env)
npm run validate:protocol-sepolia-v2
npm run validate:e2e-sepolia-v2
npm run validate:blueprint-sepolia
BLUEPRINT_LIVE_DEMO=1 npm run validate:blueprint-sepolia

# Etherscan
npm run verify:sepolia-v2
npm run verify:blueprint-sepolia

# Document sync
npm run sync:goldbit-documents
```

**Master readiness script:** `npm run validate:readiness-a-z`

---

## Honesty statements (always include externally)

- **No FCA authorisation** held or implied  
- **No UK consumer-facing service** live today  
- **Sepolia testnet only** for on-chain proof  
- **GBIT is not backed** by portfolio assets; grants vest on open market only  
- **Equity is Door A** — ordinary shares, not tokens  
- **External audit not yet performed** — engagement ready post-funding  
- **Backtest / landing charts** are illustrative — not live chain data  

---

## Contact

**Ali Niazi** · Founder, Goldbit Ltd  
gulf947@googlemail.com · 07886 615071  

*Confirm regulatory and investment decisions with qualified UK advisers.*
