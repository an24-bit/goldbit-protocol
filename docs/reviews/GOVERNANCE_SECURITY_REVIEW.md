# Governance Security Review — Goldbit V2

**Version:** 1.0  
**Date:** 2026-06-04  
**Scope:** STEP 43 Task 6 — Governance Multisig security assessment  
**Type:** Documentation review (no penetration test, no deployment)

---

## Executive Summary

Goldbit V2 governance security relies on **separation of duties** between Guardian (emergency) and Governance (policy) Safes, a **48-hour timelock**, **proposal-bound action hashes**, and an **allowlisted executor**. The architecture is sound for testnet deployment with documented gaps in rewards admin and oracle registration post-migration.

**Overall governance security posture:** **Acceptable for Sepolia** with signer policies enforced off-chain.

---

## Key Management

| Topic | Assessment | Risk |
|-------|------------|------|
| Signer keys | EOAs via Safe; HW wallet recommended | Medium if hot keys |
| Deployer key | Must not remain governance signer | High if retained |
| Key overlap Guardian/Governance | ≤1 signer policy | High if ≥3 overlap |
| Seed phrase storage | Offline encrypted backup required | Critical if plaintext |
| Sepolia vs mainnet keys | Separate key sets recommended | Medium |

### Recommendations

1. Hardware wallets for all 5 Governance signers on mainnet promotion.
2. Quarterly key rotation drill on Sepolia.
3. Deployer key fund separation — governance signers ≠ deployer.
4. No shared mnemonic across signer slots.

---

## Safe Security

| Control | Status |
|---------|--------|
| 3-of-5 threshold | ✅ Recommended |
| Separate Safe from Guardian | ✅ Required |
| Safe tx simulation before sign | ⚠️ Operator process |
| Safe Guard (module) | ❌ Not planned v1 |
| Spending limit module | N/A — no ETH custody in GovernanceV2 |

### Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Phishing Safe UI | Medium | Critical | Bookmark official URL; verify chainId |
| Malicious tx in queue | Low | Critical | Review calldata; decode with ABI |
| Wrong contract target | Medium | High | Address checklist per environment |
| Replay across chains | Low | High | Sepolia-only addresses in manifest |

---

## Threshold Security

### Governance 3-of-5

| Attack | Signers needed | Verdict |
|--------|----------------|---------|
| Single key compromise | 1 of 3 | **Blocked** |
| Two key compromise | 2 of 3 | **Blocked** |
| Three key compromise | 3 of 3 | **Captured** — S1 |

### Comparison to alternatives

| Config | Capture threshold | Liveness |
|--------|-------------------|----------|
| 2-of-5 | 2 keys | High |
| **3-of-5** | **3 keys** | **Medium** |
| 4-of-5 | 4 keys | Low |

**Recommendation:** Maintain 3-of-5 for Governance. Economic changes warrant higher bar than 2-of-5.

### Guardian + Governance collusion

| Overlap | Max combined capture |
|---------|---------------------|
| 0 shared signers | Need 3 Gov + 3 Guardian independently |
| 1 shared signer | Theoretically 3 keys if shared sits on both + 2 more on each — still requires 3 per Safe tx |
| 3+ shared | **Governance capture risk** — policy violation |

---

## Operational Risks

| ID | Risk | Severity | Mitigation |
|----|------|----------|------------|
| OR-01 | Wrong `actions[]` at execute vs approve | High | Hash verification; peer review |
| OR-02 | Timelock bypass attempt | Low | On-chain enforce |
| OR-03 | Execute while paused | Low | `ProtocolOperationsPaused` revert |
| OR-04 | Stale proposal after incident | Medium | `cancelProposal` |
| OR-05 | Governance unavailable (signers) | Medium | 2 signer loss OK; 3 loss = frozen |
| OR-06 | No rewards governance path | High | Document; future allowlist |
| OR-07 | No oracle registration path | High | Pre-migration bootstrap |

---

## Governance Capture Risks

| Vector | Description | Mitigation |
|--------|-------------|------------|
| **Safe capture** | 3+ governance keys compromised | Guardian pause; social layer; key rotation |
| **Executor allowlist expansion** | Requires redeploy — not capturable via governance alone | Immutable executor |
| **Timelock reduction** | Governance can `setTimelockDuration(1)` | Social monitoring; initial duration; signer policy |
| **Treasury wallet drain** | Governance can redirect wallets | Timelock + review; no auto-drain in one tx |
| **Malicious feed** | `updatePrimaryFeed` to attacker adapter | Timelock + feed verification; Guardian pause |
| **Guardian governance collusion** | Overlapping signers pass both | Overlap policy ≤1 |

### Timelock reduction attack

`setTimelockDuration` is callable by Governance Safe without executor. A captured Safe could shorten timelock then rush malicious proposals.

**Mitigation:**

- Monitor `TimelockUpdated` events.
- Signer policy: timelock changes require enhanced review (4/5 off-chain consensus).
- Consider minimum timelock floor in future contract version (out of scope).

---

## Signer Collusion Risks

| Scenario | Outcome |
|----------|---------|
| 3 governance signers collude | Full governance control — expected for multisig |
| 3 governance + 3 guardian (disjoint) | Full protocol control (pause + policy) |
| 2 governance + 1 guardian (overlap) | Cannot pass either Safe alone |
| Insider + external attacker | Depends on overlap and social engineering |

**Testnet note:** Sepolia governance collusion is primarily reputational risk; still document for mainnet readiness.

---

## Recovery Recommendations

| Incident | Recovery |
|----------|----------|
| 1 governance signer compromised | `removeOwner` via 3-of-4 |
| Governance Safe captured (3+ keys) | Guardian `activatePause` → plan redeploy or social fork |
| Malicious proposal approved | `cancelProposal` before execute; if executed — Guardian pause + corrective proposal |
| Wrong treasury wallet executed | Corrective `treasurySetWallet` proposal |
| Wrong oracle feed executed | Corrective `oracleUpdatePrimary` proposal + Guardian pause if prices toxic |
| Governance frozen (<3 signers) | Guardian maintains pause authority; recruit replacement signers |
| Guardian + Governance both compromised | Full redeploy; public disclosure |

---

## Security Checklist — Pre-STEP 44

| # | Item |
|---|------|
| 1 | Governance Safe ≠ Guardian Safe |
| 2 | ≤1 signer overlap |
| 3 | 5 signers onboarded with HW or secure keys |
| 4 | 3-of-5 threshold confirmed on Safe UI |
| 5 | Signers trained on `actionsHash` verification |
| 6 | `cancelProposal` drill completed |
| 7 | Incident comms channel with Guardian signers |
| 8 | Known gaps documented (rewards, oracle register) |

---

## Related Documents

- `docs/governance/GOVERNANCE_MULTISIG_SPEC.md`
- `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md`
- `docs/reviews/ORACLE_BOOTSTRAP_REVIEW.md`
- `docs/governance/OWNERSHIP_VALIDATION_REVIEW.md`
- `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`
