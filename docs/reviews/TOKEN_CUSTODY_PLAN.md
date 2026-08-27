# GoldbitToken Custody Plan — Sepolia Review

> **STATUS: SUPERSEDED**  
> **Superseded by:** STEP 46B.REVISION (2026-06-05) — Phase 1 Founder-Control Model  
> **Do not use** the reserve-multisig recommendations in the historical sections below for current operations.

**Canonical documents (use these instead):**

- [`docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`](../governance/TOKEN_ALLOCATION_ARCHITECTURE.md)
- [`docs/governance/TOKEN_CUSTODY_PLAN.md`](../governance/TOKEN_CUSTODY_PLAN.md)
- [`docs/governance/CUSTODY_WALLET_DESIGN.md`](../governance/CUSTODY_WALLET_DESIGN.md)
- [`docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md`](../governance/TOKEN_TRANSFER_EXECUTION_PLAN.md)
- [`deployments/sepolia-v2/token-custody.json`](../../deployments/sepolia-v2/token-custody.json)

---

## Current Approved Model — Phase 1 Founder Control

Goldbit is a **founder-led project**. There is no operational governance committee, board, or independent multisig signers during Phase 1.

### Founder operational authority

The founder retains operational authority over:

| Allocation bucket | GBIT | Phase 1 controller |
|-------------------|------|-------------------|
| **Private Allocation** | 500,000 | Founder |
| **Ecosystem Reserve** | 6,000,000 | Founder |
| **Growth Reserve** | 3,500,000 | Founder |
| **Total** | **10,000,000** | — |

### Custody implementation (Phase 1)

- **Three separate founder-controlled custody wallets** (hardware wallet or dedicated EOA recommended)
- **No multisig deployment required** for Phase 1 token custody
- **No 3-of-5 custody Safe requirement**
- Allocation transfers: deployer/founder → three custody wallets (STEP 46B.4)
- Bootstrap deployer EOA target balance after allocation: **0 GBIT**

### Future governance expansion (Phase 2 — not active)

Future governance may be activated when staff, governance participants, or independent signers exist. Possible models include 2-of-3 multisig, 3-of-5 multisig, timelock governance, board-controlled custody, or community governance. **No commitment** is made to any specific model.

Protocol Safes on Sepolia (`0x5C1D...7e2`, `0x1209...5322`) are **future migration infrastructure** — not an active governance committee today.

### Release accountability

Outbound distributions from allocation wallets are recorded in [`docs/governance/ALLOCATION_RELEASE_REGISTER.md`](../governance/ALLOCATION_RELEASE_REGISTER.md) (documentation only; no smart contract enforcement).

---

## Token Facts (unchanged)

| Property | Value |
|----------|-------|
| Name / Symbol | Goldbit / GBIT |
| Decimals | 18 |
| Max supply | 10,000,000 GBIT (`MAX_SUPPLY`) |
| Minting | Single constructor mint only |
| Further minting | None |
| Ownable | No admin role on token contract |

**Ownership migration does not affect `GoldbitToken`.** Module ownership is separate from GBIT custody.

---

## Historical Context (STEP 41A — archival only)

The sections below reflect the **original STEP 41A review** before STEP 46B.REVISION. They are retained for audit trail only.

<details>
<summary>Historical STEP 41A content (superseded — click to expand)</summary>

### Original custody models reviewed (41A)

1. **Deployer custody** — default after deploy; single-key risk
2. **Treasury custody** — fee routing wallets; not GBIT allocation buckets
3. **Reserve multisig custody** — **SUPERSEDED** — previously recommended 70–80% to cold Safe

### Superseded recommendations (do not follow)

| Superseded item | Replaced by |
|-----------------|-------------|
| 70% reserve multisig | 500K / 6M / 3.5M founder-controlled wallets |
| 10–15% to RewardsManager at custody step | Incremental funding from Ecosystem Reserve (operational decision) |
| Transfer before announcement to Reserve Multisig | STEP 46B.4 allocation per `TOKEN_TRANSFER_EXECUTION_PLAN.md` |
| 3-of-5 custody Safe requirement | Phase 1 founder control; Phase 2 optional |

### Original operational risks (still partially relevant)

| ID | Risk | Phase 1 mitigation |
|----|------|-------------------|
| TC-01 | Deployer holds 100% after deploy | Resolve via STEP 46B.4 allocation transfers |
| TC-06 | Deployer key = admin key pre-migration | Separate custody hardware wallets; defer ownership migration |

</details>

---

## Decision Record (updated)

| Question | Answer |
|----------|--------|
| Who holds GBIT at deploy? | Founder/deployer (100%) |
| Who controls allocation buckets (Phase 1)? | **Founder** |
| Does ownership migration affect token? | No |
| Is multisig required for custody (Phase 1)? | **No** |
| Is governance committee active? | **No** |
| Next custody step? | **STEP 46B.4** — wallet provisioning + allocation transfers |

---

*Original date: 2026-06-04 (STEP 41A). Superseded: 2026-06-05 (STEP 46B.3A).*
