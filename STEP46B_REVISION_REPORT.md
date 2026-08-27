# STEP 46B.REVISION — Governance & Custody Architecture Refinement Report

**Generated:** 2026-06-05  
**Step:** 46B.REVISION — Governance & Custody Architecture Refinement  
**Verdict:** **REVISION COMPLETE** — Documentation aligned with founder-led operational reality  
**Execution in this step:** Documentation and registry revision only — no contracts, transfers, multisig deployment, or supply changes

---

## Executive Summary

All STEP 46B governance, custody, ownership, and token allocation documentation has been reviewed and revised. The architecture no longer assumes an active Guardian/Governance 3-of-5 committee. Instead, it documents **Phase 1 — Founder Control Model** as the current operational stage, with a **Phase 2 — Governance Expansion** path that makes no commitment to any specific future model.

Allocation buckets (500K / 6M / 3.5M) and three-wallet segregation are **preserved**. Custody control during Phase 1 is **founder-operated**.

---

## Reason for Revision

| Prior assumption | Operational reality |
|------------------|---------------------|
| Active Guardian Multisig (3-of-5) controls Private Allocation | No governance committee; no independent signers |
| Active Governance Multisig (3-of-5) controls Ecosystem/Growth | Founder retains operational authority |
| Mandatory 3-of-5 custody Safe structures | Multisig not deployable or appropriate at current stage |
| 48h timelock mandatory for Growth Reserve outbound | Timelock is Phase 2 option, not Phase 1 requirement |

Goldbit is a **founder-led project** with no board, foundation, directors, or operational governance committee.

---

## Documents Updated

| # | Document | Version | Change summary |
|---|----------|---------|----------------|
| 1 | `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md` | 1.1 | Phase 1/2 model; founder control; removed mandatory multisig |
| 2 | `docs/governance/TOKEN_CUSTODY_PLAN.md` | 1.1 | Founder controller per wallet; Phase 1 security model |
| 3 | `docs/governance/TOKEN_CUSTODY_IMPLEMENTATION_PLAN.md` | 1.1 | Removed multisig prerequisites; STEP 46B.4 sequencing |
| 4 | `docs/governance/CUSTODY_WALLET_DESIGN.md` | 1.1 | Hardware wallet / EOA custody; no 3-of-5 requirement |
| 5 | `docs/governance/MULTISIG_STRUCTURE.md` | 1.1 | Renamed scope; Phase 1 founder structure; protocol Safes as future infra |
| 6 | `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md` | 1.1 | Founder prerequisites; removed 3-of-5 validation gates |
| 7 | `docs/governance/TOKEN_TRANSFER_ROLLBACK_PLAN.md` | 1.1 | Founder recovery authority; removed multisig coordination |
| 8 | `deployments/sepolia-v2/token-custody.json` | 1.1 | `governancePhase`, `founder`, `phase2GovernanceOptions` |
| 9 | `STEP46B1_ALLOCATION_ARCHITECTURE_REPORT.md` | Revised | Phase 1 summary |
| 10 | `STEP46B2_CUSTODY_WALLET_REPORT.md` | Revised | Founder control model |
| 11 | `STEP46B3_TRANSFER_EXECUTION_REPORT.md` | Revised | Updated prerequisites and validation |
| 12 | `scripts/validation/validate-token-custody.js` | Revised | Phase 1 founder checks; multisig checks skipped |

---

## Governance Changes

### Removed (as active Phase 1 assumptions)

| Element | Prior role | Revised status |
|---------|-----------|----------------|
| Guardian Multisig (3-of-5) | Private Allocation custody controller | Protocol Safe — deployed, not operational committee |
| Governance Multisig (3-of-5) | Ecosystem/Growth custody controller | Protocol Safe — deployed, not operational committee |
| Mandatory 3-of-5 custody Safes | Pre-transfer prerequisite | **Not required** Phase 1 |
| 48h timelock on Growth Reserve outbound | Mandatory | Phase 2 option only |
| Disjoint signer set policy | Active enforcement | Future Phase 2 consideration |

### Added

| Element | Detail |
|---------|--------|
| **Phase 1 — Founder Control Model** | Active governance phase |
| **Founder operational authority** | Token custody, treasury, reserves, governance admin, development |
| **Phase 2 — Governance Expansion** | Future activation triggers documented |
| **No model commitment** | 2-of-3, 3-of-5, timelock, board, community — all optional future options |

### Preserved

| Element | Detail |
|---------|--------|
| Allocation buckets | 500K / 6M / 3.5M GBIT |
| Supply invariant | 10,000,000 total |
| Option A+ principle | No new vault contracts |
| Three-wallet segregation | Separate addresses per bucket |
| Protocol Safe addresses | Documented as future migration infrastructure |

---

## Custody Changes

### Phase 1 custody model

| Wallet | Allocation | Controller | Implementation |
|--------|------------|------------|----------------|
| Private Allocation | 500,000 GBIT | Founder | Hardware wallet or dedicated EOA |
| Ecosystem Reserve | 6,000,000 GBIT | Founder | Hardware wallet or dedicated EOA |
| Growth Reserve | 3,500,000 GBIT | Founder | Hardware wallet or dedicated EOA |

### Registry changes (`token-custody.json` v1.1)

| Field | Value |
|-------|-------|
| `governancePhase` | `phase1-founder-control` |
| `operationalModel` | `founder-led` |
| `founder.address` | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| `controllerMultisigs` | Replaced by `futureMigrationInfrastructure` |
| Wallet `controller` | `"Founder"` (all three) |
| Wallet `threshold` | `"founder-control"` |

### Transfer plan changes

| Aspect | Before | After |
|--------|--------|-------|
| Pre-transfer gate | 3-of-5 Safe owner verification | Founder control + address distinctness |
| Prerequisite | Deploy three Gnosis Safes | Provision three founder-controlled wallets |
| Recovery authority | Guardian/Governance signers | Founder direct control |
| Next execution step | 46B.3 (with Safe deploy) | **46B.4** (wallet provision + transfer) |

---

## Security Rationale

### Phase 1 accepted trade-offs

| Trade-off | Rationale |
|-----------|-----------|
| Single-point-of-control (founder) | Matches operational reality; no signers available |
| No on-chain multisig for custody | Multisig without independent signers provides no real security benefit |
| No mandatory timelock on outbound | Founder discretion appropriate at current scale |

### Phase 1 compensating controls

| Control | Implementation |
|---------|----------------|
| Hardware wallet custody | Recommended for all reserve wallets |
| Offline key backup | Required |
| Separate reserve wallets | One address per bucket — limits blast radius |
| Operational security procedures | Documented |
| Recovery procedures | Documented key-loss response |
| Supply cap | On-chain `MAX_SUPPLY` unchanged |
| Wallet segregation | Three distinct custody addresses |
| Excluded wallet checks | Protocol Safes and treasury wallets cannot receive bucket GBIT |
| Validation script | Automated supply and balance integrity checks |

### Why multisig was removed as Phase 1 requirement

Deploying 3-of-5 Safes without independent signers would create the **appearance** of distributed control while the founder likely holds multiple keys or sole operational access. The revised architecture documents actual control rather than aspirational governance structures.

---

## Future Governance Roadmap (Phase 2)

### Activation triggers

Phase 2 may be activated when:

- Staff are hired
- Governance participants exist
- Independent signers are available
- Operational scale justifies multisig governance

### Possible future models (no commitment)

| Model | Context |
|-------|---------|
| 2-of-3 multisig | Small team, limited signers |
| 3-of-5 multisig | Institutional governance |
| Timelock governance | `GovernanceV2` proposal lifecycle |
| Board-controlled custody | Foundation or board oversight |
| Community governance | Stakeholder participation |

### Protocol infrastructure already deployed

| Asset | Address | Future role |
|-------|---------|-------------|
| Guardian Protocol Safe | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` | `EmergencyController` owner (ownership migration) |
| Governance Protocol Safe | `0x1209C570805d37928A4B2637aa9fB167Fe9b5322` | `GovernanceV2` owner (ownership migration) |

Custody wallet migration and protocol ownership migration may occur independently when Phase 2 is activated.

---

## Validation Script Changes

`scripts/validation/validate-token-custody.js` revised:

| Check | Phase 1 behaviour |
|-------|-------------------|
| Governance phase | Must be `phase1-founder-control` |
| Custody wallet type | Accepts EOA or Safe |
| Founder control | Verifies `controller: Founder` in registry |
| Multisig threshold | **SKIP** |
| Timelock duration | **SKIP** |
| Supply / balance integrity | Unchanged |

---

## What Was Not Done (by design)

| Activity | Status |
|----------|--------|
| Contract modifications | ❌ Not performed |
| Token transfers | ❌ Not performed |
| Supply changes | ❌ Not performed |
| New contract deployment | ❌ Not performed |
| Multisig deployment | ❌ Not performed |
| Ownership migration | ❌ Not performed |

---

## Success Criteria

| Criterion | Status |
|-----------|--------|
| Governance architecture matches actual project structure | ✅ |
| Founder retains control during Phase 1 | ✅ |
| Future governance path documented | ✅ |
| No governance assumptions based on non-existent signers | ✅ |
| Documentation internally consistent | ✅ |
| Allocation invariant preserved (500K + 6M + 3.5M = 10M) | ✅ |
| Three-wallet segregation preserved | ✅ |

---

## Final Recommendation Before STEP 46B.4

# PROCEED TO STEP 46B.4

**STEP 46B.4 — Custody Wallet Provisioning & Allocation Transfer**

### Objectives

1. **Provision three founder-controlled custody wallet addresses** (hardware wallet recommended):
   - Private Allocation: 500,000 GBIT
   - Ecosystem Reserve: 6,000,000 GBIT
   - Growth Reserve: 3,500,000 GBIT

2. **Populate** `deployments/sepolia-v2/token-custody.json` with addresses; set `deployed: true`.

3. **Run pre-transfer validation:**
   ```bash
   CUSTODY_PHASE=pre npm run validate:token-custody
   ```

4. **Execute allocation transfers** per `TOKEN_TRANSFER_EXECUTION_PLAN.md` (T1 → T2 → T3).

5. **Run post-transfer validation:**
   ```bash
   CUSTODY_PHASE=post npm run validate:token-custody
   ```

6. **Generate** `STEP46B4_ALLOCATION_TRANSFER_REPORT.md`.

### Not required before 46B.4

- Multisig deployment
- Governance committee formation
- Ownership migration (STEP 47)
- Contract modifications

### Sequencing after 46B.4

| Step | Activity | When |
|------|----------|------|
| 46B.4 | Wallet provision + allocation transfers | Next |
| 47+ | Protocol ownership migration | When Phase 2 triggers met (optional) |
| Phase 2 | Custody governance expansion | When independent signers exist |

---

## Related Documents

- `docs/governance/TOKEN_ALLOCATION_ARCHITECTURE.md` (v1.1)
- `docs/governance/TOKEN_CUSTODY_PLAN.md` (v1.1)
- `docs/governance/CUSTODY_WALLET_DESIGN.md` (v1.1)
- `docs/governance/MULTISIG_STRUCTURE.md` (v1.1)
- `docs/governance/TOKEN_TRANSFER_EXECUTION_PLAN.md` (v1.1)
- `deployments/sepolia-v2/token-custody.json` (v1.1)
- `STEP46B1_ALLOCATION_ARCHITECTURE_REPORT.md`
- `STEP46B2_CUSTODY_WALLET_REPORT.md`
- `STEP46B3_TRANSFER_EXECUTION_REPORT.md`

---

**Revision complete.** Architecture reflects founder-led Phase 1 operational reality with a documented, non-committal Phase 2 migration path.
