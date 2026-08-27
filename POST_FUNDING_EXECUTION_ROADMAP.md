# Post-Funding Execution Roadmap — Goldbit Protocol

**Version:** 1.0  
**Date:** 2026-06-04  
**Trigger:** Funding close (Scenario B baseline)  
**Prerequisite:** STEP 54 PASS; engineering **FROZEN**  
**Scope:** Operational and defect-only engineering path to mainnet gate  
**Excludes:** Architecture redesign, tokenomics changes, discretionary feature work

---

## 1. Roadmap Purpose

This roadmap defines **what Goldbit executes after funding closes**, in **dependency order**, with **evidence requirements** at each gate. It maps `PRE_FUNDING_GAP_REGISTER.md` items to a time-sequenced plan.

No mainnet deployment occurs until `MAINNET_GO_LIVE_CRITERIA.md` is satisfied.

---

## 2. Execution Principles

| Principle | Application |
|-----------|-------------|
| Engineering freeze | Code changes only for confirmed defects |
| Audit-first | PF-01 before PF-10 |
| Custody before publicity | PF-04 before broad retail messaging |
| Validate before launch | Mainnet STEP 47/48 required |
| Document everything | Reports and registers updated at each gate |

---

## 3. Phase Overview

```text
FUNDING CLOSE
    │
    ├─ Phase 1: Audit & legal kickoff        (Weeks 0–4)
    ├─ Phase 2: Audit execution              (Weeks 2–12)
    ├─ Phase 3: Remediation & keys           (Weeks 8–16)
    ├─ Phase 4: Operations hardening         (Weeks 10–18)
    ├─ Phase 5: Mainnet deploy & validate    (Weeks 14–20)
    └─ Phase 6: Go-live gate review          (Week 18–22)
```

Phases overlap where dependencies allow. Weeks are indicative from funding close (T+0).

---

## 4. Phase 1 — Audit & Legal Kickoff (T+0 to T+4 weeks)

**Funding tranche:** Tranche 1 (see `FUNDING_PLAN.md`)

| ID | Work item | Owner | Output / evidence |
|----|-----------|-------|-------------------|
| PF-01a | Select audit firm; execute SOW | Engineering + Ops | Signed SOW, kickoff date |
| PF-01b | Deliver STEP 50/51 package + STEP 53 manifest | Engineering | Auditor receipt log |
| PF-05a | Engage legal counsel; disclosure review | Legal | Counsel engagement letter |
| PF-07a | Configure `ETHERSCAN_API_KEY` | Engineering | Env documented (not in repo) |
| PF-07b | Verify Sepolia contracts | Engineering | Etherscan verified badges |
| — | Update `INVESTOR_TRACKING_REGISTER.md` to `CM` | Founder | Committed investors logged |

### Phase 1 exit gate

| Criterion | Required |
|-----------|----------|
| Audit firm engaged | Yes |
| Sepolia Etherscan verification complete | Yes |
| Legal counsel engaged | Yes |
| Engineering freeze acknowledged in writing | Yes |

---

## 5. Phase 2 — Audit Execution (T+2 to T+12 weeks)

**Funding tranche:** Tranche 1–2

| ID | Work item | Owner | Output / evidence |
|----|-----------|-------|-------------------|
| PF-01c | Audit review cycles | Audit firm + Engineering | Draft findings |
| PF-03a | Procure hardware wallets | Ops | Device inventory |
| PF-03b | Draft key ceremony procedure | Ops | Offline ceremony doc |
| PF-08a | Select monitoring stack | Engineering | Architecture decision record |
| PF-12 | Regulatory pathway scoping (if UK) | Legal | Scope memo (external) |

### Engineering during audit

| Allowed | Not allowed |
|---------|-------------|
| Clarify auditor questions | New features |
| Reproduce reported issues | Tokenomics changes |
| Fix **confirmed** defects if blocking audit progress | Architecture redesign |
| Documentation updates | Sepolia redeploy without cause |

### Phase 2 exit gate

| Criterion | Required |
|-----------|----------|
| Draft audit report received | Yes |
| Findings logged in `AUDITOR_FINDINGS_TRACKER.md` | Yes |
| Hardware wallets procured | Yes |
| Monitoring design approved | Yes |

---

## 6. Phase 3 — Remediation & Keys (T+8 to T+16 weeks)

**Funding tranche:** Tranche 2–3

| ID | Work item | Owner | Output / evidence |
|----|-----------|-------|-------------------|
| PF-02 | Remediate Critical/High findings | Engineering | Fixes + tests (287+ passing) |
| PF-02b | Re-audit or sign-off per firm process | Audit firm | Clearance letter |
| PF-03c | Execute hardware wallet migration | Ops | PM-01 complete |
| PF-04a | Finalize custody wallet addresses | Ops | `token-custody.json` updated |
| PF-04b | Execute GBIT custody transfers | Ops | On-chain tx hashes |
| PF-04c | Run `CUSTODY_PHASE=post npm run validate:token-custody` | Engineering | PASS log |
| PF-06 | Publish audit report (full or summary) | Legal + Ops | Public URL or investor distribution |

### Defect-only engineering rules

If remediation requires contract changes:

1. Log finding ID in `AUDITOR_FINDINGS_TRACKER.md`
2. Implement minimal fix
3. Run full test suite + coverage
4. Redeploy to Sepolia **only if** bytecode change required
5. Re-run STEP 47/48 on Sepolia
6. Update deployment manifest

### Phase 3 exit gate

| Criterion | Required |
|-----------|----------|
| Zero open Critical audit findings | Yes |
| Zero open High findings (or legal-approved acceptance) | Yes |
| PM-01 hardware migration | Yes |
| PM-02 custody transfers | Yes |
| Audit report published | Yes |

---

## 7. Phase 4 — Operations Hardening (T+10 to T+18 weeks)

**Funding tranche:** Tranche 3

| ID | Work item | Owner | Output / evidence |
|----|-----------|-------|-------------------|
| PF-08b | Deploy monitoring (alerts per PM-05) | Engineering + Ops | Alert test log |
| PF-09 | Incident response drill | Ops | `INCIDENT_DRILL_RECORD.md` |
| PF-05b | Finalize investor/regulatory disclosures | Legal | Signed-off materials |
| PF-11a | Plan mainnet oracle feed set | Engineering | Feed manifest |
| PM-10 | Pause → review → resume drill | Ops | Drill record |
| PM-11 | Git tag release for deployment commit | Engineering | Tag + changelog |

### Monitoring minimum (from PM-05)

| Monitor | Alert |
|---------|-------|
| Emergency state | Non-NORMAL |
| Oracle health | Primary unhealthy > threshold |
| Sleeve events | SafetyExit, RecoveryTriggered |
| Governance | ProposalApproved → timelock tracking |

### Phase 4 exit gate

| Criterion | Required |
|-----------|----------|
| PM-05 monitoring live | Yes |
| PM-10 incident drill complete | Yes |
| PM-11 release tagged | Yes |
| Disclosures legally cleared | Yes |

---

## 8. Phase 5 — Mainnet Deploy & Validate (T+14 to T+20 weeks)

**Funding tranche:** Tranche 4

| ID | Work item | Owner | Output / evidence |
|----|-----------|-------|-------------------|
| PF-10a | Mainnet deployment (STEP 52 bytecode) | Engineering | `deployments/mainnet-v2/addresses.json` |
| PF-10b | Mainnet Etherscan verification | Engineering | Verified contracts |
| PF-11b | Register mainnet oracle feeds | Engineering | Feed registration log |
| PM-08 | XAU/XAG feeds if in launch scope | Engineering | Documented if deferred |
| PM-09a | `npm run validate:protocol-mainnet-v2` (or equivalent) | Engineering | PASS report |
| PM-09b | `npm run validate:e2e-mainnet-v2` (or equivalent) | Engineering | PASS report |

### Mainnet deployment constraints

| Rule | Detail |
|------|--------|
| Bytecode | Must match audit-reviewed commit (STEP 52 + remediation) |
| Ownership | Phase 1 founder control unless PM-04 explicitly activated |
| No launch | Deploy + validate ≠ public go-live |
| Rollback plan | Emergency pause procedure documented before go-live decision |

### Phase 5 exit gate

| Criterion | Required |
|-----------|----------|
| Mainnet contracts deployed | Yes |
| Mainnet Etherscan verified | Yes |
| Mainnet STEP 47 equivalent PASS | Yes |
| Mainnet STEP 48 equivalent PASS | Yes |

---

## 9. Phase 6 — Go-Live Gate Review (T+18 to T+22 weeks)

**Funding tranche:** Tranche 4

| Work item | Owner | Reference |
|-----------|-------|-----------|
| Complete `MAINNET_GO_LIVE_CRITERIA.md` checklist | Founder + Engineering | All mandatory gates |
| Go / no-go decision meeting | Founder + Legal + Ops | Minutes recorded |
| If GO: authorize public launch | Founder | Launch authorization record |
| If NO-GO: log blockers in gap register | Ops | Updated `PRE_FUNDING_GAP_REGISTER.md` |

Go-live is a **business and compliance decision**, not an engineering default after deploy.

---

## 10. Workstream RACI

| Workstream | Responsible | Accountable | Consulted | Informed |
|------------|-------------|-------------|-----------|----------|
| Audit | Engineering | Founder | Audit firm | Investors |
| Remediation | Engineering | Founder | Audit firm | Legal |
| Custody / keys | Ops | Founder | Legal | Investors |
| Monitoring | Engineering | Ops | — | Founder |
| Legal / regulatory | Legal | Founder | — | Investors |
| Mainnet deploy | Engineering | Founder | Audit firm | Ops |
| Go-live decision | Founder | Founder | Legal, Engineering, Ops | Investors |

---

## 11. Risk Register (Execution)

| Risk | Mitigation |
|------|------------|
| Audit findings exceed remediation budget | 10% contingency in `FUNDING_PLAN.md` |
| Audit delays | Parallel ops work (keys, monitoring design) |
| Custody transfer error | Validation scripts + small test transfer first |
| Mainnet oracle feed unavailable | Document deferral; adjust launch scope |
| Regulatory hold | Go-live gate requires legal clearance |
| Scope creep | Engineering freeze policy |

---

## 12. Deferred (Explicitly Out of Scope)

These items do **not** execute in this roadmap unless funding and go-live criteria explicitly expand scope:

| ID | Item |
|----|------|
| PF-13 | Ownership → executor/multisig (Phase 2) |
| PF-18 | Portfolio rebalance execution |
| PF-19 | AssetVault |
| PF-20 | On-chain vesting per bucket |
| PF-21 | Protocol-wide 5% release governor |
| PF-22 | DAO / staking |
| PF-23 | Upgradeable proxy path |

---

## 13. Deliverables Index (Post-Funding)

| Phase | Expected deliverables |
|-------|----------------------|
| 1 | Audit SOW, Sepolia verification log |
| 2 | Draft audit report, ceremony draft, monitoring design |
| 3 | Remediation commits, custody report, published audit |
| 4 | Monitoring runbook, drill records, legal clearance |
| 5 | Mainnet manifest, mainnet validation reports |
| 6 | Go-live decision record |

---

## 14. Cross-References

| Document | Role |
|----------|------|
| `FUNDING_PLAN.md` | Tranches and amounts |
| `PRE_FUNDING_GAP_REGISTER.md` | Gap IDs |
| `PRE_MAINNET_ACTION_REGISTER.md` | PM-01–PM-14 |
| `MAINNET_GO_LIVE_CRITERIA.md` | Final gate |
| `INVESTOR_TRACKING_REGISTER.md` | Investor updates at each phase |

---

*Post-funding execution roadmap. Planning only. No mainnet action until go-live gate.*
