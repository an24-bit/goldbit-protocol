# Goldbit Ltd — Backup & Recovery Plan

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Scope:** Founder-led · Sepolia only · small startup  

**Related:** `security-policy.md`, `incident-response-plan.md`, `key-management-runbook.md`, `docs/privacy/data-retention-policy.md`

---

## 1. Purpose

Ensure Goldbit can recover from:

- Lost or stolen founder device  
- Corrupted or deleted repositories  
- Lost cloud/hosting account access (via recovery codes)  
- Lost wallet access (within backup policy limits)  
- Accidental deletion of business documents  

**Reality check:** A lost **seed phrase with no backup** is **unrecoverable**. Prevention beats recovery.

---

## 2. What we back up

| Asset | Priority | Method | Frequency | Location |
|-------|----------|--------|-----------|----------|
| Git repositories | Critical | Remote git host | Continuous on push | GitHub/GitLab **[TBD]** |
| Local uncommitted work | High | Encrypted disk backup / Time Machine | Daily | Encrypted disk / trusted cloud |
| Business docs (Goldbit-Documents) | Critical | Copy + optional cloud sync | Weekly minimum | Offline + **[TBD cloud]** |
| Password manager vault | Critical | Vendor encrypted sync + emergency kit | Continuous | Vendor + offline kit |
| MFA recovery codes | Critical | Paper / offline | On each new account | Offline sealed storage |
| Wallet seed phrases | Critical | Paper / metal; **never cloud photo** | On creation + verify | Offline secure location |
| Hardware wallet PIN knowledge | Critical | Memory + sealed note if used | — | Separate from seed |
| `.env` / deploy credentials | Critical | Encrypted archive (not git) | On change | Offline encrypted USB/disk |
| Domain / DNS export | Medium | Registrar export / screenshots of settings | Quarterly | Docs folder offline |
| Sepolia addresses / manifests | High | In-repo `deployments/` + docs sync | On deploy | Git |

---

## 3. What we do **not** back up to cloud

- Seed phrases / mnemonics (plaintext or photo)  
- Raw private keys in email or Drive/Dropbox  
- Unencrypted dumps of KYC (N/A today)  

---

## 4. Wallet recovery procedures

### 4.1 Hardware wallet recovery

| Step | Action |
|------|--------|
| 1 | Obtain genuine replacement device if needed |
| 2 | Recover using **official** device flow only |
| 3 | Enter seed offline from paper/metal — never into a website |
| 4 | Verify addresses match expected Sepolia / allocation addresses |
| 5 | If seed compromised, **do not reuse** — rotate to new wallets and transfer assets; treat as incident |

### 4.2 Software / hot key recovery

| Step | Action |
|------|--------|
| 1 | Restore from encrypted key backup if one exists |
| 2 | If only seed exists, import into controlled environment |
| 3 | Rotate: create new key, transfer, abandon old key for ops |
| 4 | Update manifests and access inventory |

### 4.3 Unrecoverable loss

If seed and all copies are lost:

1. Accept loss of control of that address  
2. For ownable contracts still controlled by another key/Safe — use remaining authority  
3. Document incident; plan redeploy / ownership strategy with counsel if mainnet (future)  
4. On Sepolia, redeploy may be acceptable — still log the failure  

---

## 5. Source code recovery

| Scenario | Recovery |
|----------|----------|
| Local disk failure | `git clone` from remote |
| Remote repo deleted | Contact git host support; restore from local clone / mirrors |
| Bad commit / force-push | Reflog / prior tags; avoid force-push to main |
| Ransomware on laptop | Reimage machine; restore from git + encrypted backups; rotate all credentials |

---

## 6. Cloud / SaaS account recovery

| Step | Action |
|------|--------|
| 1 | Use official account recovery + MFA recovery codes |
| 2 | If email takeover: recover email first (highest priority) |
| 3 | Rotate password; re-enrol MFA; revoke sessions |
| 4 | Check DNS/hosting for unauthorised changes  
| 5 | Notify contacts if public site was defaced |

---

## 7. Business documents recovery

| Step | Action |
|------|--------|
| 1 | Restore latest offline/cloud copy of `Goldbit-Documents` |
| 2 | Re-run sync scripts from `goldbit-platform` if needed (`npm run sync:goldbit-documents`) |
| 3 | Verify PASS / investor PDFs integrity |

---

## 8. Backup testing schedule

| Test | Cadence |
|------|---------|
| Clone repo on clean machine | Quarterly |
| Restore encrypted docs backup | Quarterly |
| Verify seed backup readability (without exposing to camera) | Semi-annual |
| Confirm MFA recovery codes still valid | Semi-annual |
| Hardware wallet recovery drill (optional spare device) | Before mainnet |

Record tests:

```text
Date | Test | Result | Issues | Tester
```

---

## 9. Recovery Time Objectives (targets — startup realistic)

| Asset | RTO (target) | RPO (target) |
|-------|--------------|--------------|
| Public website | 48 hours | Last good deploy |
| Git repos | 24 hours | Last push |
| Founder email | 24–72 hours (vendor dependent) | N/A |
| Sepolia ops key | Hours–days if backup exists; else permanent loss | Last on-chain state |
| Hardware treasury key | Days if seed backup exists | On-chain balances unchanged |

---

## 10. Roles

| Role | Responsibility |
|------|----------------|
| Founder | Perform backups; hold offline seeds; run recovery drills |
| Future Ops | Shared runbooks; dual custody of backup locations (not dual copies of same seed in one place carelessly) |

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial backup & recovery plan |
