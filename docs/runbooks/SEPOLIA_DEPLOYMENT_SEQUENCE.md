# Sepolia Deployment Sequence — Goldbit V2

**Version:** 1.1 (revised STEP 46B.3A)  
**Network:** Sepolia (`chainId` 11155111)  
**Governance phase:** Phase 1 — Founder Control Model  
**Prerequisite:** STEP 41A remediation complete; `.env` configured per `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md` and `.env.example`

> **Phase 1 context:** Goldbit is a founder-led project. There is **no operational governance committee** during Phase 1. Token custody uses **founder-controlled wallets** — not multisig custody Safes. Protocol Safes in `addresses.json` are **future migration infrastructure** (LEGACY targets for Phase 2).

---

## Overview

```mermaid
flowchart TD
    A[1. Deploy contracts] --> B[2. Deploy adapters]
    B --> C[3. Register oracle feeds]
    C --> D[4. Validate feeds]
    D --> E[5. Configure treasury addresses]
    E --> F[46B.4a Provision custody wallets]
    F --> G[46B.4b Allocation transfers]
    G --> H[46B.4c Validate custody]
    H --> I{Phase 2 activated?}
    I -->|No - current| J[10. Phase 1 final validation]
    I -->|Yes - future| K[6-9. Protocol Safe config + ownership migration]
    K --> L[10. Post-migration validation]
```

**Critical rules:**

1. Steps 3–4 **must** complete before **Phase 2** ownership migration (step 8). `registerAssetFeed()` is not governance-executable today (see `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`).
2. **STEP 46B.4 (custody provisioning + allocation transfers) does not require** ownership migration, multisig deployment, or governance committee formation.
3. Steps 6–9 are **Phase 2 — LEGACY / deferred** until independent signers exist.

---

## Phase 1 Sequence (current — STEP 45 through 46B.4)

| Step | Activity | Status |
|------|----------|--------|
| 1 | Deploy contracts | ✅ STEP 45 |
| 2 | Deploy adapters | Operator |
| 3 | Register oracle feeds | ✅ STEP 46 |
| 4 | Validate feeds | ✅ STEP 46A (testnet exception) |
| 5 | Configure treasury addresses | ✅ At deploy |
| **46B.4a** | **Provision founder-controlled custody wallets** | **Next** |
| **46B.4b** | **Execute allocation transfers (500K / 6M / 3.5M)** | After 46B.4a |
| **46B.4c** | **Validate custody balances** | After 46B.4b |
| 10 | Phase 1 final validation | After 46B.4c |

---

## Step 1 — Deploy Contracts

### Purpose

Deploy the full V2 protocol stack to Sepolia.

### Prerequisites

- `SEPOLIA_RPC_URL` set
- `PRIVATE_KEY` funded with Sepolia ETH
- `npm run compile` succeeds

### Command

```bash
npm run deploy:sepolia-v2
```

### Expected outputs

| Artifact | Path |
|----------|------|
| Address manifest | `deployments/sepolia-v2/addresses.json` |
| Deployment report | `deployments/sepolia-v2/deployment-report.md` |

### Verify

- All 10 contracts have non-null addresses in `addresses.json`
- `ownershipStatus` = `"pending"`
- `deployedAt` and `deployer` populated

### On failure

See **Deployment failure** in `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md`.

---

## Step 2 — Deploy Adapters

Deploy `ChainlinkAdapter` and `PythCacheAdapter` per asset. Record addresses in `deployments/sepolia-v2/feeds.manifest.json`.

See version 1.0 procedure for adapter deploy commands. On failure: see **Oracle failure** in rollback plan.

---

## Step 3 — Register Oracle Feeds

Call `OracleManagerV2.registerAssetFeed` as **deployer** (founder/deployer owns `OracleManagerV2` during Phase 1).

**Must complete before Phase 2 ownership migration** — not required before STEP 46B.4 custody transfers.

---

## Step 4 — Validate Feeds

Confirm `getValidatedPrice()` succeeds per registered asset. On Sepolia testnet, primary Chainlink staleness with backup failover is an accepted exception per `STEP46A_ORACLE_RESOLUTION_REPORT.md`.

---

## Step 5 — Configure Treasury Addresses

Verify `addresses.json` → `treasuryWallets` matches `.env`. Treasury wallets route **fee revenue** — they are **not** GBIT allocation custody wallets.

During Phase 1, deployer may call `TreasuryManagerV2.set*Wallet` directly if correction is needed pre-migration.

---

## STEP 46B.4a — Founder-Controlled Custody Wallet Provisioning

### Purpose

Provision three **distinct** founder-controlled custody wallet addresses before any GBIT allocation transfer.

### Prerequisites

- STEP 46B.REVISION architecture approved
- `deployments/sepolia-v2/token-custody.json` reviewed (`governancePhase: phase1-founder-control`)
- Hardware wallet / offline backup procedures in place (recommended)

### Procedure

| # | Wallet | Target allocation | Controller |
|---|--------|-------------------|------------|
| 1 | Private Allocation | 500,000 GBIT | Founder |
| 2 | Ecosystem Reserve | 6,000,000 GBIT | Founder |
| 3 | Growth Reserve | 3,500,000 GBIT | Founder |

1. Generate or provision **three separate addresses** (hardware wallet or dedicated EOA — **not** protocol Safes).
2. Confirm addresses are distinct from:
   - Deployer bootstrap address (will hold 0 GBIT after allocation)
   - Protocol Safes (`0x5C1D...7e2`, `0x1209...5322`)
   - Treasury fee wallets
3. Update `token-custody.json`:
   - `privateAllocationWallet.address`
   - `ecosystemReserveWallet.address`
   - `growthReserveWallet.address`
   - Set `deployed: true` per wallet

### Verify

```bash
CUSTODY_PHASE=pre npm run validate:token-custody
```

Expected: governance phase PASS; addresses populated; no excluded-wallet overlap.

### Not required (Phase 1)

- ❌ Guardian Multisig custody Safe deployment
- ❌ Governance Multisig custody Safe deployment
- ❌ 3-of-5 threshold configuration
- ❌ Ownership migration

**Canonical reference:** `docs/governance/CUSTODY_WALLET_DESIGN.md`

---

## STEP 46B.4b — Allocation Transfers

### Purpose

Transfer entire 10,000,000 GBIT from founder/deployer to three custody wallets.

### Prerequisites

- STEP 46B.4a complete — all addresses populated and validated
- Founder/deployer holds 10,000,000 GBIT
- Rollback plan reviewed: `docs/governance/TOKEN_TRANSFER_ROLLBACK_PLAN.md`

### Procedure

Execute as founder/deployer EOA in single session (T1 → T2 → T3):

| Transfer | Amount | To |
|----------|--------|-----|
| T1 | 500,000 GBIT | Private Allocation Wallet |
| T2 | 6,000,000 GBIT | Ecosystem Reserve Wallet |
| T3 | 3,500,000 GBIT | Growth Reserve Wallet |

**Canonical reference:** `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`

Record each `txHash` in `token-custody.json` → `transfers.transactions`.

---

## STEP 46B.4c — Custody Validation

### Purpose

Confirm allocation integrity after transfers.

### Command

```bash
CUSTODY_PHASE=post npm run validate:token-custody
```

### Expected

| Wallet | GBIT |
|--------|------|
| Private Allocation | 500,000 |
| Ecosystem Reserve | 6,000,000 |
| Growth Reserve | 3,500,000 |
| Founder/deployer | **0** |
| Total | 10,000,000 |

Set `token-custody.json` `status: "allocated"` on PASS.

---

## Phase 2 Steps — LEGACY (deferred)

> **Classification: LEGACY** — These steps apply when Phase 2 governance expansion is activated and independent signers exist. They are **not required** for Phase 1 founder control or STEP 46B.4.

### Step 6 — Configure Guardian Protocol Safe (LEGACY — Phase 2)

Prepare the Safe that will own `EmergencyController` **after** ownership migration.

- Address in `addresses.json` → `guardianMultisig` (`0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` on Sepolia)
- **Not** a Phase 1 custody controller
- **Not** an operational governance committee today

### Step 7 — Configure Governance Protocol Safe (LEGACY — Phase 2)

Prepare the Safe that will own `GovernanceV2` **after** ownership migration.

- Address in `addresses.json` → `governanceMultisig` (`0x1209C570805d37928A4B2637aa9fB167Fe9b5322` on Sepolia)
- **Not** a Phase 1 custody controller

### Step 8 — Ownership Migration (LEGACY — Phase 2)

Transfer module ownership from deployer to protocol Safes and `GovernanceExecutorV2`.

```bash
DRY_RUN=true npm run ownership:transfer-v2   # preview
npm run ownership:transfer-v2                # execute
```

**Defer until:** independent signers available and operator explicitly activates Phase 2.

**Does not affect `GoldbitToken` custody** — GBIT remains in founder-controlled allocation wallets unless separately migrated.

### Step 9 — Ownership Validation (LEGACY — Phase 2)

```bash
npm run validate:ownership-v2
```

---

## Step 10 — Final System Validation

### Phase 1 checklist (current)

| # | Check | Command / action |
|---|-------|------------------|
| 1 | Token supply | `totalSupply == MAX_SUPPLY == 10M` |
| 2 | Custody allocation | `CUSTODY_PHASE=post npm run validate:token-custody` |
| 3 | Registry updated | `token-custody.json` `status: allocated` |
| 4 | Emergency NORMAL | `EmergencyController.currentEmergencyState() == 0` |
| 5 | Oracle reads | `getValidatedPrice` per registered asset |
| 6 | Founder/deployer GBIT | `0` after 46B.4b |
| 7 | Release register | `docs/governance/ALLOCATION_RELEASE_REGISTER.md` ready for use |
| 8 | Ownership status | `ownershipStatus: pending` acceptable in Phase 1 |

### Phase 2 additional checks (when activated)

| # | Check |
|---|-------|
| 9 | `npm run validate:ownership-v2` (post-migration) |
| 10 | `ownershipStatus == "migrated"` in `addresses.json` |
| 11 | Protocol Safe addresses documented |

### Sign-off

Deployment lead records:

- Date / block of allocation transfers (46B.4b)
- Custody wallet addresses (founder-controlled)
- Feed manifest `lastVerifiedBlock` values
- Phase 1 governance disclosure (founder operational authority)
- Known limitations (`STEP46A_ORACLE_RESOLUTION_REPORT.md`)

---

## Related Documents

| Document | Purpose |
|----------|---------|
| `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md` | Phase 1 architecture (canonical) |
| `docs/governance/TOKEN_CUSTODY_PLAN.md` | Custody plan (canonical) |
| `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md` | Transfer procedure |
| `docs/governance/ALLOCATION_RELEASE_REGISTER.md` | Distribution record |
| `docs/reviews/TOKEN_CUSTODY_PLAN.md` | **SUPERSEDED** — historical 41A review |
| `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md` | Feed registration governance gap |
| `docs/runbooks/SEPOLIA_ROLLBACK_PLAN.md` | Failure recovery |
| `STEP46B_FINAL_REVIEW_REPORT.md` | Architecture review |
| `STEP46B_REVISION_REPORT.md` | Phase 1 revision summary |

---

*Revised STEP 46B.3A — Phase 1 Founder Control Model.*
