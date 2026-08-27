# Goldbit Ltd — Mainnet Readiness Checklist

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Current network:** **Sepolia testnet only**  
**Mainnet:** **Not deployed** · **Do not deploy** from this document  

**Disclaimer:** Operational readiness framework only. Not legal advice. Not FCA authorisation. Passing technical gates does **not** mean UK retail launch is permitted. Related: root `MAINNET_GO_LIVE_CRITERIA.md`, `docs/security/`, `docs/governance/`.

---

## 1. Purpose

Define a **pass/fail** framework before any Ethereum **mainnet** deployment or public reliance on production contracts.

| Term | Meaning |
|------|---------|
| **PASS** | Criterion met with recorded evidence |
| **FAIL** | Not met — **blocks** mainnet deploy and/or go-live as marked |
| **N/A** | Not applicable (record why) |
| **Deploy** | Bytecode live on Ethereum mainnet |
| **Go-live** | Public may rely on mainnet system |

**Rule:** Do not treat Sepolia success as mainnet readiness.

---

## 2. Overall status (as of 11 July 2026)

| Gate family | Current result |
|-------------|----------------|
| Audit completed | **FAIL** |
| Audit remediation | **FAIL** (no external findings yet) |
| Legal review | **FAIL** |
| Governance review | **FAIL** (Phase 1 founder EOA; migration not done) |
| Multisig setup | **FAIL** (infra may exist; not operational target ownership) |
| Hardware wallets | **FAIL** / incomplete |
| Incident procedures | **PASS** (docs) · **FAIL** (drills / mainnet-specific) |
| Monitoring | **FAIL** |
| Key management | **PARTIAL** → treat as **FAIL** for mainnet |
| Disaster recovery | **PARTIAL** → treat as **FAIL** for mainnet |
| Communications plan | **FAIL** |

### Master verdict

| Decision | Status |
|----------|--------|
| **Mainnet deploy authorised?** | **NO — FAIL** |
| **Public go-live authorised?** | **NO — FAIL** |

---

## 3. How to use

1. Work section by section.  
2. Tick **PASS** only with evidence link/path/date.  
3. Any **FAIL** in a **BLOCKING** row means **no deploy**.  
4. Re-run this checklist after audit remediation and counsel sign-off.  
5. **This file does not deploy contracts.**

Evidence log template:

```text
Gate ID | PASS/FAIL | Evidence | Date | Reviewer
```

---

# A. Audit completed — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| A1 | External firm engaged under signed letter | ☐ PASS / ☑ **FAIL** | |
| A2 | Scope covers V2 stack + adapters + token + rewards + governance + emergency | ☐ PASS / ☑ **FAIL** | |
| A3 | Final written audit report received | ☐ PASS / ☑ **FAIL** | |
| A4 | Report references exact commit hash / bytecode to be deployed | ☐ PASS / ☑ **FAIL** | |
| A5 | Critical/High findings count documented | ☐ PASS / ☑ **FAIL** | |

**Section A result:** ☑ **FAIL** · ☐ PASS  

---

# B. Audit remediation — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| B1 | All Critical findings fixed or formally accepted in writing | ☐ PASS / ☑ **FAIL** | |
| B2 | All High findings fixed or formally accepted in writing | ☐ PASS / ☑ **FAIL** | |
| B3 | Medium/Low dispositioned with owners and dates | ☐ PASS / ☑ **FAIL** | |
| B4 | Regression tests updated; full suite green (record count) | ☐ PASS / ☑ **FAIL** | Sepolia: 312 tests — **not** a substitute for post-audit suite |
| B5 | Re-audit / delta review completed if required by firm | ☐ PASS / ☑ **FAIL** / ☐ N/A | |
| B6 | Findings tracker closed for launch-blocking items | ☐ PASS / ☑ **FAIL** | |

**Section B result:** ☑ **FAIL** · ☐ PASS  

---

# C. Legal review — BLOCKING for go-live · CONDITIONAL for bare deploy*

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| C1 | Counsel perimeter / token briefing reviewed (`docs/legal/token-classification-brief.md`) | ☐ PASS / ☑ **FAIL** | Facts draft only; no opinion |
| C2 | Written counsel advice: mainnet deploy implications for UK perimeter | ☐ PASS / ☑ **FAIL** | |
| C3 | Decision recorded: outside perimeter **or** authorisation path before any UK marketing | ☐ PASS / ☑ **FAIL** | |
| C4 | Financial promotions review of site/decks if public mainnet announcement | ☐ PASS / ☑ **FAIL** / ☐ N/A | |
| C5 | IP assignment founder → Goldbit Ltd executed | ☐ PASS / ☑ **FAIL** | |
| C6 | No active public UK retail GBIT sale without counsel clearance | ☐ PASS / ☑ **FAIL** (confirm continuously) | Policy intent exists |

\*Bare deploy without publicity still needs C1–C2 at founder discretion; **recommended BLOCKING**. This checklist treats **C1–C3 as BLOCKING**.

**Section C result:** ☑ **FAIL** · ☐ PASS  

---

# D. Governance review — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| D1 | Company decision log: mainnet go/no-go minuted | ☐ PASS / ☑ **FAIL** | |
| D2 | Founder governance principles acknowledged (`founder-governance.md`) | ☐ PASS / ☑ **FAIL** | |
| D3 | On-chain authority matrix reviewed for mainnet roles | ☐ PASS / ☑ **FAIL** | Phase 1 still deployer EOA |
| D4 | Timelock / governance parameters confirmed for production | ☐ PASS / ☑ **FAIL** | |
| D5 | Separation of company board vs protocol multisig documented | ☐ PASS / ☑ **FAIL** | Options paper exists; mainnet confirmation **FAIL** |
| D6 | No DAO claims in public materials for Phase 1 | ☐ PASS / ☑ **FAIL** (verify copy) | |

**Section D result:** ☑ **FAIL** · ☐ PASS  

---

# E. Multisig setup — BLOCKING before ownership migration / mainnet value

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| E1 | Guardian Safe deployed, tested, owners documented | ☐ PASS / ☑ **FAIL** | May exist as infra — not active Phase 1 owner |
| E2 | Governance Safe deployed, tested, owners documented | ☐ PASS / ☑ **FAIL** | |
| E3 | Signer set, threshold, and replacement procedure written | ☐ PASS / ☑ **FAIL** | |
| E4 | Ownership migration dry-run on Sepolia completed | ☐ PASS / ☑ **FAIL** | |
| E5 | Mainnet ownership targets match `OWNERSHIP_TARGETS.md` | ☐ PASS / ☑ **FAIL** | |
| E6 | Emergency pause path tested with intended Guardian signers | ☐ PASS / ☑ **FAIL** | |

**Section E result:** ☑ **FAIL** · ☐ PASS  

---

# F. Hardware wallets — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| F1 | Hardware wallets procured from official channels | ☐ PASS / ☑ **FAIL** | |
| F2 | Seeds generated on-device; offline backups verified | ☐ PASS / ☑ **FAIL** | |
| F3 | Deployer / treasury / allocation roles mapped to devices | ☐ PASS / ☑ **FAIL** | |
| F4 | No mainnet private keys stored only in browser hot wallets | ☐ PASS / ☑ **FAIL** | |
| F5 | PIN/passphrase policy understood; recovery drill done | ☐ PASS / ☑ **FAIL** | |

**Section F result:** ☑ **FAIL** · ☐ PASS  

---

# G. Incident procedures — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| G1 | Company IR plan exists (`docs/security/incident-response-plan.md`) | ☑ **PASS** | Docs present |
| G2 | Protocol Guardian IR runbook reviewed for mainnet | ☐ PASS / ☑ **FAIL** | Exists; mainnet drill **FAIL** |
| G3 | SEV definitions agreed; on-call = founder (or roster) | ☐ PASS / ☑ **FAIL** | |
| G4 | Tabletop SEV-1 (key leak) completed within last 6 months | ☐ PASS / ☑ **FAIL** | |
| G5 | Pause authority reachable within target response time | ☐ PASS / ☑ **FAIL** | |
| G6 | Evidence preservation steps understood | ☐ PASS / ☑ **FAIL** | |

**Section G result:** ☑ **FAIL** (drills/mainnet) · Docs alone ≠ PASS for go-live  

---

# H. Monitoring — BLOCKING for go-live

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| H1 | Production RPC / indexing strategy chosen and funded | ☐ PASS / ☑ **FAIL** | |
| H2 | Alerts for pause state, owner changes, large transfers | ☐ PASS / ☑ **FAIL** | |
| H3 | Oracle staleness / deviation alerts | ☐ PASS / ☑ **FAIL** | |
| H4 | Keeper health monitoring | ☐ PASS / ☑ **FAIL** | |
| H5 | Uptime / on-call acknowledgement path | ☐ PASS / ☑ **FAIL** | |
| H6 | Log retention compatible with incident needs | ☐ PASS / ☑ **FAIL** | |

**Section H result:** ☑ **FAIL** · ☐ PASS  

---

# I. Key management — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| I1 | Privileged access inventory complete (`access-control-policy.md`) | ☐ PASS / ☑ **FAIL** | Template; fill TBD fields |
| I2 | MFA on git, email, DNS, hosting | ☐ PASS / ☑ **FAIL** | Verify |
| I3 | No secrets in git; secret scan clean on release tag | ☐ PASS / ☑ **FAIL** | |
| I4 | Deploy key / CI secrets rotated for mainnet release | ☐ PASS / ☑ **FAIL** | |
| I5 | Separation: personal keys ≠ protocol keys | ☐ PASS / ☑ **FAIL** | |
| I6 | Break-glass recovery codes offline | ☐ PASS / ☑ **FAIL** | |

**Section I result:** ☑ **FAIL** · ☐ PASS  

---

# J. Disaster recovery — BLOCKING for go-live

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| J1 | Backup & recovery plan exists | ☑ **PASS** | `docs/security/backup-recovery-plan.md` |
| J2 | Git restore tested from clean machine | ☐ PASS / ☑ **FAIL** | |
| J3 | Docs backup restore tested | ☐ PASS / ☑ **FAIL** | |
| J4 | Wallet recovery drill (hardware) completed | ☐ PASS / ☑ **FAIL** | |
| J5 | RTO/RPO accepted for mainnet ops | ☐ PASS / ☑ **FAIL** | |
| J6 | Key-person sealed instructions pack exists | ☐ PASS / ☑ **FAIL** | Plan exists; pack **TBD** |

**Section J result:** ☑ **FAIL** · ☐ PASS  

---

# K. Communications plan — BLOCKING for public go-live

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| K1 | Public status page / announcement channel designated | ☐ PASS / ☑ **FAIL** | |
| K2 | Pre-approved copy: Sepolia ≠ mainnet; no FCA approval claims | ☐ PASS / ☑ **FAIL** | |
| K3 | Incident comms roles (founder only vs counsel) defined | ☐ PASS / ☑ **FAIL** | In IR plan — confirm |
| K4 | Investor/counsel notification list for SEV-1/2 | ☐ PASS / ☑ **FAIL** | |
| K5 | Website updated for mainnet addresses only after verify | ☐ PASS / ☑ **FAIL** | |
| K6 | No “guaranteed returns” / asset-backing language | ☐ PASS / ☑ **FAIL** (audit copy) | |

**Section K result:** ☑ **FAIL** · ☐ PASS  

---

# L. Additional technical gates — BLOCKING

| ID | Criterion | Result | Evidence |
|----|-----------|--------|----------|
| L1 | Release tag cut from audited commit | ☐ PASS / ☑ **FAIL** | |
| L2 | Mainnet deploy scripts reviewed (no hardcoded test keys) | ☐ PASS / ☑ **FAIL** | |
| L3 | Feed/oracle mainnet addresses configured and validated | ☐ PASS / ☑ **FAIL** | |
| L4 | Post-deploy validation suite PASS (47/48-equivalent) | ☐ PASS / ☑ **FAIL** | |
| L5 | Etherscan verification complete on mainnet | ☐ PASS / ☑ **FAIL** | |
| L6 | Rollback / pause drill on mainnet within 24h of deploy | ☐ PASS / ☑ **FAIL** | |
| L7 | Sepolia remains clearly labelled as non-production | ☐ PASS / ☑ **FAIL** | |

**Section L result:** ☑ **FAIL** · ☐ PASS  

---

## 4. Sign-off table (complete only when all BLOCKING = PASS)

| Role | Name | Signature | Date | Deploy? | Go-live? |
|------|------|-----------|------|---------|----------|
| Founder | Ali Niazi Ghadim | | | ☐ Yes ☐ No | ☐ Yes ☐ No |
| Counsel (if engaged) | | | | ☐ Yes ☐ No ☐ N/A | ☐ Yes ☐ No ☐ N/A |
| Auditor (report reliance) | | | | Report ref: | |

**Current sign-off:** **Not authorised.**

---

## 5. Minimum path from today (Sepolia) → ready

```text
1. Fund company
2. Counsel scoping → legal path clear
3. External audit → remediate → (delta if needed)
4. Hardware wallets + multisig ownership migration (Sepolia dry-run then mainnet plan)
5. Monitoring + IR drills
6. Cut audited release tag
7. Re-run THIS checklist → all BLOCKING PASS
8. Only then consider deploy (still not “UK retail live”)
```

---

## 6. Related documents

| Doc | Path |
|-----|------|
| Go-live criteria (detailed gates) | `MAINNET_GO_LIVE_CRITERIA.md` |
| Pre-mainnet actions | `PRE_MAINNET_ACTION_REGISTER.md` |
| Security suite | `docs/security/` |
| Custody / Safes | `docs/governance/` |
| Capital plan | `docs/business/capital-plan/` |
| Data room index | `docs/investors/data-room-index.md` |

---

## 7. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial mainnet readiness framework (Sepolia-only baseline = FAIL) |

**Reminder:** Completing checkboxes does not deploy contracts. No mainnet actions are authorised by this file alone.
