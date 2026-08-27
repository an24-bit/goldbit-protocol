# Goldbit V2 — Auditor Findings Tracker

**Version:** 1.0  
**Date:** 2026-06-06  
**Audit firm:** _TBD_  
**Audit start:** _TBD_  
**Audit end:** _TBD_  
**Repository tag:** _TBD_

---

## Severity Definitions

| Severity | Definition |
|----------|------------|
| **Critical** | Direct fund loss, permanent freeze, or protocol capture — exploitable without privileged access |
| **High** | Significant impact or privileged abuse path with material risk |
| **Medium** | Conditional exploit, griefing, or trust-boundary weakness |
| **Low** | Minor impact, informational, or best-practice deviation |
| **Informational** | Documentation, gas, or style — no security impact |

## Status Values

| Status | Meaning |
|--------|---------|
| `Open` | Reported by auditor; not yet triaged |
| `Acknowledged` | Accepted; fix planned |
| `Disputed` | Under review; may be downgraded or rejected |
| `Fixed` | Remediation merged; pending re-review |
| `Verified` | Auditor confirmed fix |
| `Accepted` | Known limitation accepted with disclosure |
| `Won't Fix` | Intentional design; documented |

---

## Findings Register

| ID | Severity | Finding | Status | Owner | Resolution | Notes |
|----|----------|---------|--------|-------|------------|-------|
| — | — | _No auditor findings recorded yet_ | — | — | — | Populate when audit engagement begins |

---

## Pre-Disclosed Items (not auditor findings — design disclosures)

These are **known and accepted** Phase 1 characteristics disclosed to auditors before engagement. Track here only if auditor elevates to formal finding.

| ID | Severity | Item | Disclosure doc | Accepted? |
|----|----------|------|----------------|-----------|
| PRE-01 | Centralization | Deployer holds 100% GBIT + all admin roles | `AUDIT_TOKENOMICS_DISCLOSURE.md` | ✅ Phase 1 |
| PRE-02 | Centralization | Software deployer wallet (not hardware) | `CURRENT_WALLET_OWNERSHIP_REPORT.md` | ☐ Pre-mainnet fix |
| PRE-03 | Tokenomics | Allocation buckets not on-chain | `TOKENOMICS_IMPLEMENTATION_AUDIT.md` | ✅ Option A+ |
| PRE-04 | Rewards | `updateRewardBalance` owner discretion | `AUDIT_TOKENOMICS_DISCLOSURE.md` | ✅ Disclosed |
| PRE-05 | Governance | No executor path for oracle registration | `ORACLE_BOOTSTRAP_REVIEW.md` | ✅ Bootstrap model |
| PRE-06 | Governance | Protocol Safes inactive | `token-custody.json` | ✅ Phase 2 |
| PRE-07 | Operational | Etherscan not verified | `AUDIT_DEPLOYMENT_EVIDENCE.md` | ☐ Pre-mainnet |

---

## Remediation Workflow

```text
Auditor reports finding
        │
        ▼
   Triage (48h) ──► Assign Owner + Severity confirm
        │
        ├──► Fix required → branch → PR → Fixed
        │                      │
        │                      ▼
        │               Auditor re-review → Verified
        │
        ├──► Accepted risk → document → Accepted
        │
        └──► Disputed → evidence review → Disputed / downgraded
```

---

## Summary Dashboard

_Update after audit completion._

| Severity | Open | Fixed | Verified | Accepted | Total |
|----------|------|-------|----------|----------|-------|
| Critical | 0 | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 0 | 0 |
| Medium | 0 | 0 | 0 | 0 | 0 |
| Low | 0 | 0 | 0 | 0 | 0 |
| Informational | 0 | 0 | 0 | 0 | 0 |
| **Total** | **0** | **0** | **0** | **0** | **0** |

---

## Change Log

| Date | Action | By |
|------|--------|-----|
| 2026-06-06 | Tracker created — pre-audit | Engineering |

---

*Findings tracker for external audit engagement. Update as audit progresses.*
