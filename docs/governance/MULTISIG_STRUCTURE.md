# Governance & Custody Structure — Goldbit V2

**Version:** 1.1 (REVISED)  
**Status:** STEP 46B.REVISION  
**Governance phase:** Phase 1 — Founder Control Model  
**Date:** 2026-06-05  
**Network:** Sepolia (production follows same phased approach)

---

## Purpose

This document defines Goldbit's **current** governance and custody structure and documents the **future** path to governance expansion. It replaces assumptions of an active 3-of-5 Guardian/Governance committee with the operational reality of a founder-led project.

---

## Operational Reality (Phase 1)

Goldbit is currently a **founder-led project**:

| Fact | Implication |
|------|-------------|
| No governance committee | No 3-of-5 signer committee operates token custody |
| No board or foundation | No board-controlled custody |
| No independent signers | Multisig thresholds are not enforceable today |
| Founder retains authority | Token custody, treasury, reserves, governance admin, development |

**Phase 1 custody does not require multisig deployment.**

---

## Structure Overview (Phase 1)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     PHASE 1 — FOUNDER CONTROL                        │
├─────────────────────────────────────────────────────────────────────┤
│  Founder (0x411e...5218)                                            │
│    ├── Token custody authority                                      │
│    ├── Treasury administration                                      │
│    ├── Reserve management                                           │
│    ├── Governance administration                                    │
│    └── Development decisions                                        │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
  │ Private     │   │ Ecosystem   │   │ Growth      │
  │ Allocation  │   │ Reserve     │   │ Reserve     │
  │ 500K GBIT   │   │ 6M GBIT     │   │ 3.5M GBIT   │
  └─────────────┘   └─────────────┘   └─────────────┘

  Security: hardware wallet, offline backup, separate wallets, recovery procedures
```

---

## Token Custody (Phase 1)

| Wallet | Allocation | Controller | Threshold |
|--------|------------|------------|-----------|
| Private Allocation | 500,000 GBIT | Founder | Founder control |
| Ecosystem Reserve | 6,000,000 GBIT | Founder | Founder control |
| Growth Reserve | 3,500,000 GBIT | Founder | Founder control |

### Outbound transfer approval (Phase 1)

| Source | Approval | Documentation |
|--------|----------|---------------|
| Private Allocation | Founder decision | Allocation register |
| Ecosystem Reserve | Founder decision | Allocation register |
| Growth Reserve | Founder decision | Written justification |

---

## Protocol Infrastructure (deployed, not operational committee)

Sepolia protocol Safes exist from earlier deployment steps. They are **future migration infrastructure** — not an active governance committee for token custody.

### Guardian Protocol Safe

| Field | Value |
|-------|-------|
| Address (Sepolia) | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` |
| Type | Gnosis Safe (deployed) |
| Phase 1 status | **Deployed — not active operational committee** |
| Intended future role | `EmergencyController` owner (post-ownership-migration) |
| Phase 1 token custody | **Does not control** GBIT allocation buckets |

### Governance Protocol Safe

| Field | Value |
|-------|-------|
| Address (Sepolia) | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` |
| Type | Gnosis Safe (deployed) |
| Phase 1 status | **Deployed — not active operational committee** |
| Intended future role | `GovernanceV2` owner (post-ownership-migration) |
| Phase 1 token custody | **Does not control** GBIT allocation buckets |

> **Note:** These Safes were configured with 3-of-5 thresholds during testnet deployment scaffolding. That configuration does **not** imply an operational governance committee exists. Independent signers are not available during Phase 1.

---

## Phase 1 Security Model

| Control | Implementation |
|---------|----------------|
| Hardware wallet custody | Recommended |
| Offline key backup | Required |
| Separate reserve wallets | Required (one per bucket) |
| Operational security procedures | Documented |
| Recovery procedures | Documented key-loss and incident response |

### Primary Phase 1 risk

| Risk | Mitigation |
|------|------------|
| Founder key compromise | Hardware wallet, offline backup, recovery procedures |
| Single-point-of-control | Accepted during founder-led stage; Phase 2 path documented |

---

## Phase 2 — Governance Expansion (future)

### Activation triggers

Phase 2 may be activated when:

- Staff are hired
- Governance participants exist
- Independent signers are available
- Operational scale justifies multisig governance

### Possible future models (no commitment)

| Model | Use case |
|-------|----------|
| 2-of-3 multisig | Small team with limited signers |
| 3-of-5 multisig | Institutional governance with independent signers |
| Timelock governance | `GovernanceV2` proposal lifecycle for material actions |
| Board-controlled custody | Foundation or board oversight of reserves |
| Community governance | Token-holder or stakeholder participation |

**No commitment is made to any specific future governance model.**

### Phase 2 structure (illustrative — not committed)

```
┌─────────────────────────────────────────────────────────────────────┐
│              PHASE 2 — GOVERNANCE EXPANSION (FUTURE)                 │
├──────────────────────────┬──────────────────────────────────────────┤
│   Protocol Safe(s)       │   Custody wallet control (TBD model)      │
│   (ownership migration)  │   May adopt multisig / timelock / board   │
└──────────────────────────┴──────────────────────────────────────────┘
```

Custody wallet migration and protocol ownership migration may occur independently or together, depending on the model selected when Phase 2 is activated.

---

## On-Chain Timelock (context)

`GovernanceV2` includes a 48-hour default timelock (`DEFAULT_TIMELOCK_DURATION = 172800`). This applies to **protocol module admin actions** via `GovernanceExecutorV2` when ownership migration is complete.

| Application | Phase 1 | Phase 2 (optional) |
|-------------|---------|-------------------|
| Module admin changes | Not active (deployer-owned) | Via governance proposal |
| Growth Reserve GBIT releases | Founder discretion | May adopt timelock if governance expanded |
| Emergency pause | Not active (deployer-owned) | Via protocol Safe if migrated |

Timelock is **not mandatory** for Phase 1 token custody outbound transfers.

---

## Signature Requirements Matrix

### Phase 1 (current)

| Action | Authority | Threshold |
|--------|-----------|-----------|
| Private allocation GBIT transfer | Founder | Founder control |
| Ecosystem reserve GBIT transfer | Founder | Founder control |
| Growth reserve GBIT transfer | Founder | Founder control |
| One-time allocation transfer (46B.4) | Deployer/founder EOA | Single key (bootstrap) |
| Protocol module admin | Deployer (pre-migration) | Deployer control |

### Phase 2 (future — illustrative)

| Action | Possible authority | Possible threshold |
|--------|-------------------|------------------|
| Emergency pause | Protocol Safe | 2-of-3 or 3-of-5 (TBD) |
| Reserve GBIT transfer | Custody multisig or board | TBD |
| Module admin change | Governance proposal path | TBD + timelock |

---

## Production Migration Considerations

| Element | Phase 1 (Sepolia/mainnet) | Phase 2 (when activated) |
|---------|--------------------------|--------------------------|
| Custody control | Founder hardware wallets | TBD governance model |
| Protocol ownership | Deployer (pre-migration) | Protocol Safe(s) |
| Signer sets | Founder only | Independent signers if multisig adopted |
| `token-custody.json` | Phase 1 registry | Updated for Phase 2 model |
| Audit trail | On-chain txs + JSON registry | Enhanced per governance model |

---

## Validation

| Requirement | Confirmed |
|-------------|-----------|
| Phase 1 reflects founder-led reality | ✅ |
| No assumption of non-existent signers | ✅ |
| Three-wallet bucket segregation preserved | ✅ |
| Protocol Safes distinguished from custody | ✅ |
| Phase 2 path documented without commitment | ✅ |
| Allocation sum = 10M | ✅ |

---

## Related Documents

- `docs/governance/CUSTODY_WALLET_DESIGN.md`
- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md`
- `docs/governance/TOKEN_CUSTODY_PLAN.md`
- `deployments/sepolia-v2/token-custody.json`
- `docs/governance/GUARDIAN_MULTISIG_SPEC.md` (protocol Safe spec — future migration context)
- `docs/governance/GOVERNANCE_MULTISIG_SPEC.md` (protocol Safe spec — future migration context)

---

**Revised.** Phase 1 founder control is the active model. Multisig structures are future options only.
