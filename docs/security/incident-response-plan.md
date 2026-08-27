# Goldbit Ltd — Incident Response Plan

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Scope:** Founder-led · **Sepolia only** · no live customer funds  

**Related:** `security-policy.md`, `access-control-policy.md`, `backup-recovery-plan.md`  
**Protocol companion:** `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md` (on-chain pause / Guardian Phase 2)

---

## 1. Purpose

Detect, contain, eradicate, and recover from security and operational incidents affecting Goldbit’s keys, code, cloud accounts, website, or Sepolia deployment — and communicate honestly without overclaiming.

---

## 2. Incident definition

An **incident** is any event that actually or potentially:

- Exposes private keys, seeds, or credentials  
- Compromises email, git, DNS, or hosting  
- Allows unauthorised contract control or malicious upgrade path  
- Defaces the public site or publishes false “offers”  
- Causes significant data loss  
- Creates legal/regulatory exposure (e.g. fraud using Goldbit’s name)

---

## 3. Severity levels

| Level | Name | Definition (startup / Sepolia context) | Response target | Examples |
|-------|------|----------------------------------------|-----------------|----------|
| **SEV-1** | Critical | Active compromise of keys/admin; ongoing attacker control; public defacement with scam content | **Immediate** (minutes–1 hour) | Seed leaked; deployer key drained authority; DNS hijack to phishing site |
| **SEV-2** | High | Credible exploit path or confirmed intrusion without full control yet; urgent credential risk | **< 4 hours** | MFA bypass suspected; repo force-push by unknown; malware on founder laptop |
| **SEV-3** | Medium | Limited impact; contained or Sepolia-only glitch; no key loss | **< 1 business day** | Accidental secret in git (caught fast); site outage; stale testnet feeds |
| **SEV-4** | Low | Informational; process failure; no evidence of abuse | **Next planning slot** | Doc error; failed backup test; suspicious but blocked login |

**Note:** On Sepolia there is no customer fund loss, but **SEV-1** still applies to key/admin compromise because habits and reputation matter and mainnet must not inherit weak response.

---

## 4. Roles (founder-led)

| Role | Who | Duty |
|------|-----|------|
| **Incident Commander** | Founder | Classify severity; decide pause/rotate/comms |
| **Operator** | Founder | Execute technical steps |
| **Counsel** | When engaged | Legal/regulatory notification advice |
| **External help** | Optional | Host support, auditor, forensic — if needed |

If incapacitated, offline instructions should identify a trusted person who can **revoke cloud sessions** using recovery docs — **without** needing protocol seed access unless explicitly arranged.

---

## 5. Response phases

```text
1. DETECT → 2. CLASSIFY → 3. CONTAIN → 4. ERADICATE → 5. RECOVER → 6. LESSONS
```

### 5.1 Detect

Sources: login alerts, git notifications, unusual nonce/activity on deployer, user reports, self-discovery.

### 5.2 Classify

Assign SEV-1–4 using §3. When unsure, **classify higher**.

### 5.3 Contain (first actions)

| Priority | Action |
|----------|--------|
| 1 | Disconnect affected device from network if malware suspected |
| 2 | Revoke sessions: email, git, hosting, DNS |
| 3 | Rotate passwords + MFA on critical accounts |
| 4 | If chain keys exposed: stop using key; pause protocol if owner powers allow (`EmergencyController`) |
| 5 | Take website offline or restore last known good deploy if defaced |
| 6 | Preserve logs/evidence (screenshots, tx hashes) before wiping |

### 5.4 Eradicate

- Remove malware; reinstall OS if needed  
- Delete leaked secrets from git history if published (rotate anyway — history rewrite ≠ enough)  
- Invalidate API tokens and deploy keys  

### 5.5 Recover

- Restore from `backup-recovery-plan.md`  
- Redeploy site  
- Confirm Sepolia ownership and pause state  
- Generate new wallets if old seeds suspect  

### 5.6 Lessons learned

Within **7 days** of SEV-1/2 close:

```text
What happened | Root cause | What worked | What to change | Owner | Due date
```

---

## 6. Playbooks (short)

### 6.1 Suspected private key / seed compromise (SEV-1)

1. Assume worst case.  
2. If still owner: pause via EmergencyController if appropriate.  
3. Move any residual value to a **new** hardware wallet address.  
4. Never reuse compromised seed.  
5. Update custody inventory; notify counsel if mainnet/value involved (future).  
6. Public statement only if users/public at risk — honest, no panic hype.

### 6.2 Email / cloud admin compromise (SEV-1 / SEV-2)

1. Recover email (enables reset of everything else).  
2. Rotate email password + MFA; check forwarding rules and filters.  
3. Rotate git, DNS, hosting, banks.  
4. Audit sent mail for fraud.  
5. Warn counterparties if attacker mailed them.

### 6.3 Malicious git commit / dependency (SEV-2)

1. Freeze deploys.  
2. Identify bad commit; revert.  
3. Rotate CI secrets.  
4. Audit `package.json` / lockfile changes.  
5. Rescan for secrets.

### 6.4 Website defacement / fake presale (SEV-1)

1. Unpublish or rollback.  
2. Check DNS and host access logs.  
3. Post correction on official channels only.  
4. Report phishing domains if applicable.

### 6.5 Sepolia operational anomaly (SEV-3)

1. Confirm whether keys are safe.  
2. Check oracle/keeper logs.  
3. Document; fix; no public drama unless trust impact.

---

## 7. Communication rules

| Audience | Rule |
|----------|------|
| Public | Facts only; no “FCA approved”; no fake assurances |
| Investors / counsel | Timely factual brief for SEV-1/2 |
| Attackers | Do not negotiate alone on wallet drains without advice |
| Press | Founder only; optional |

---

## 8. Evidence preservation

Before reimaging:

- Export auth logs if available  
- Note timestamps (UTC)  
- Save tx hashes / contract addresses  
- Keep copies of phishing emails as `.eml`  

---

## 9. Regulatory / legal

Goldbit currently has **no UK customers** and **no FCA authorisation**.  
Still seek counsel if:

- Personal data breach (when processing exists)  
- Fraud using company identity  
- Mainnet funds at risk (future)  

Do **not** wait for counsel to **contain** a SEV-1 (rotate keys / revoke sessions).

---

## 10. Incident log template

```text
ID: INC-YYYY-XXX
Severity: SEV-
Detected: 
Detector: 
Summary: 
Systems affected: 
Containment actions: 
Root cause: 
Recovery: 
External notice: Y/N
Closed date: 
```

---

## 11. Testing

| Exercise | Cadence |
|----------|---------|
| Tabletop SEV-1 key leak | Semi-annual |
| Session revoke drill | Semi-annual |
| Align with Guardian pause drill | Before mainnet |

---

## 12. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial incident response plan (Sepolia / founder-led) |
