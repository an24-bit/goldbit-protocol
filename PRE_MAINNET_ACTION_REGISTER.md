# Goldbit V2 — Pre-Mainnet Action Register

**Version:** 1.0  
**Date:** 2026-06-06  
**Purpose:** Track mandatory and recommended actions before mainnet deployment  
**Prerequisite:** External audit complete; critical/high findings resolved

---

## Priority Legend

| Priority | Meaning |
|----------|---------|
| **P0 — Blocker** | Must complete before mainnet |
| **P1 — Required** | Strongly required; mainnet risk if skipped |
| **P2 — Recommended** | Best practice; can follow shortly after mainnet |
| **P3 — Future** | Phase 2 / post-launch |

---

## Action Register

### 1. Hardware Wallet Migration

| Field | Value |
|-------|-------|
| **ID** | PM-01 |
| **Priority** | **P0 — Blocker** |
| **Status** | ☐ Not started |
| **Owner** | Operator / Founder |
| **Target** | Before mainnet deploy |

**Scope:**

- Migrate deployer/admin key from Hardhat software wallet to hardware wallet (Ledger/Trezor or equivalent)
- Generate custody wallet keys on separate hardware devices
- Establish offline encrypted seed backup procedure
- Document key ceremony and recovery procedure
- Revoke/retire software deployer key after migration

**Evidence required:**

- Wallet type documentation per custody wallet
- Updated `token-custody.json` with hardware wallet references
- Key ceremony record (offline, not in repo)

**Reference:** `CURRENT_WALLET_OWNERSHIP_REPORT.md`, `STEP46B4B_DEFERRAL_REVIEW.md`

---

### 2. Custody Transfers (STEP 46B.5)

| Field | Value |
|-------|-------|
| **ID** | PM-02 |
| **Priority** | **P0 — Blocker** |
| **Status** | ☐ Not started |
| **Owner** | Operator / Founder |
| **Target** | Before mainnet; recommended before audit report publication |

**Scope:**

- Finalize three custody wallet addresses (replace TBD placeholders)
- Execute allocation transfers:
  - 500,000 GBIT → Private Allocation Wallet
  - 6,000,000 GBIT → Ecosystem Reserve Wallet
  - 3,500,000 GBIT → Growth Reserve Wallet
- Deployer balance → 0 GBIT
- Run `CUSTODY_PHASE=post npm run validate:token-custody`

**Evidence required:**

- On-chain transfer transaction hashes
- `token-custody.json` updated with addresses and `transfers.status: complete`
- `STEP46B5_TRANSFER_EXECUTION_REPORT.md` (or equivalent)

**Reference:** `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`, `deployments/sepolia-v2/token-custody.json`

---

### 3. Etherscan Verification

| Field | Value |
|-------|-------|
| **ID** | PM-03 |
| **Priority** | **P1 — Required** |
| **Status** | ☐ Not started |
| **Owner** | Engineering |
| **Target** | Before audit handoff or immediately after |

**Scope:**

- Set `ETHERSCAN_API_KEY` in environment
- Verify all 10 core V2 contracts on Sepolia
- Verify 6 oracle adapter contracts
- Repeat for mainnet deployment post-audit
- Document verification commands in runbook

**Contracts to verify (Sepolia):**

| Contract | Address |
|----------|---------|
| GoldbitToken | `0xF6DD273bB3aB6Db5fc8147DDBb7235EDC266d568` |
| EmergencyController | `0x8E27acc5be89E94835ce8eA1B6D0c7311c173461` |
| OracleManagerV2 | `0x63FEE52c18bF3E75194121530bCf5CececF0A677` |
| RulesEngineV2 | `0x003Bb473957F13376a9591632c7006A46a71453d` |
| RecoveryCoordinatorV2 | `0xb6f1dD3108192337C78CEFd623a9572bBCCBdd4a` |
| AllocationEngineV2 | `0x1855705fBFA7241173E843f901FD440ABfC659f3` |
| TreasuryManagerV2 | `0xbc9201c05384b1990A03b54F0d35339510c78a26` |
| RewardsManagerV2 | `0x0a9506121c0A60D275B654Eabc4A6A42c2079dD9` |
| GovernanceV2 | `0x1015774b82cdF31097c0F6465CF508d2075B451F` |
| GovernanceExecutorV2 | `0x045754fCaE43C71eF4eBB19A3AEa4b4C00F44648` |

**Evidence required:** Etherscan "Verified" badge on all contracts; verification tx log

---

### 4. Ownership Migration (Optional — Phase 2)

| Field | Value |
|-------|-------|
| **ID** | PM-04 |
| **Priority** | **P3 — Future** (Phase 2) |
| **Status** | ☐ Deferred |
| **Owner** | Operator / Governance |
| **Target** | When Phase 2 triggers |

**Triggers (any):**

- Staff hired
- Independent governance signers available
- Operational scale justifies multisig
- Explicit Phase 2 activation decision

**Scope:**

- Activate Guardian Safe (3-of-5) and Governance Safe (3-of-5) with independent signers
- Run `npm run ownership:transfer-v2`
- Run `OWNERSHIP_PHASE=post npm run validate:ownership-v2`
- Update `addresses.json` → `ownershipStatus: migrated`

**Not required before mainnet** under Phase 1 founder control model.

**Reference:** `docs/governance/MULTISIG_STRUCTURE.md`, `scripts/ownership/transfer-ownership-v2.js`

---

### 5. Monitoring Implementation

| Field | Value |
|-------|-------|
| **ID** | PM-05 |
| **Priority** | **P1 — Required** |
| **Status** | ☐ Not started |
| **Owner** | Engineering / Operations |
| **Target** | Before mainnet launch |

**Scope:**

| Monitor | Alert condition |
|---------|-----------------|
| Emergency state | `currentEmergencyState != NORMAL` |
| Oracle health | `primaryHealthy == false` for > N minutes |
| Oracle both down | `ALL_ORACLES_UNAVAILABLE` revert pattern |
| Pyth cache staleness | Backup `updatedAt` beyond heartbeat |
| Sleeve state changes | `SafetyExitTriggered`, `RecoveryTriggered` events |
| Treasury balance | Unexpected accumulation |
| Governance proposals | `ProposalApproved` → timelock tracking |
| Safe transactions | Queue activity (Phase 2) |

**Implementation options:**

- OpenZeppelin Defender / Forta / custom indexer
- PagerDuty or equivalent on-call integration
- Hermes refresh automation for Pyth backups

**Evidence required:** Monitoring runbook, alert routing diagram, test alert log

---

## Additional Pre-Mainnet Actions

| ID | Action | Priority | Status | Owner |
|----|--------|----------|--------|-------|
| PM-06 | Resolve all Critical/High audit findings | P0 | ☐ | Engineering |
| PM-07 | Publish audit report (public or summary) | P1 | ☐ | Legal / Ops |
| PM-08 | Mainnet oracle feed registration (incl. XAU/XAG if available) | P1 | ☐ | Engineering |
| PM-09 | Mainnet deployment + validation (repeat STEP 47/48) | P0 | ☐ | Engineering |
| PM-10 | Incident response drill (pause → review → resume) | P1 | ☐ | Operations |
| PM-11 | Git tag release for mainnet deployment | P1 | ☐ | Engineering |
| PM-12 | Investor-facing disclosure (Phase 1 → mainnet transition) | P1 | ☐ | Legal |
| PM-13 | Rewards pool funding procedure documented | P2 | ☐ | Operations |
| PM-14 | Allocation release register operational | P2 | ☐ | Operations |

---

## Completion Checklist (mainnet gate)

| # | Gate | PM-ID | Done |
|---|------|-------|------|
| 1 | External audit complete | — | ☐ |
| 2 | Zero open Critical findings | PM-06 | ☐ |
| 3 | Zero open High findings (or accepted with disclosure) | PM-06 | ☐ |
| 4 | Hardware wallet migration | PM-01 | ☐ |
| 5 | Custody transfers executed | PM-02 | ☐ |
| 6 | Mainnet contracts Etherscan verified | PM-03 | ☐ |
| 7 | Monitoring live | PM-05 | ☐ |
| 8 | Mainnet STEP 47/48 validation passed | PM-09 | ☐ |
| 9 | Incident drill completed | PM-10 | ☐ |
| 10 | Audit report published | PM-07 | ☐ |

---

## Change Log

| Date | Action |
|------|--------|
| 2026-06-06 | Register created at STEP 51 |

---

*Pre-mainnet action register. Update as actions complete.*
