# Goldbit Ltd — Access Control Policy

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Scope:** Founder-led · Sepolia only · small startup  

**Related:** `security-policy.md`, `backup-recovery-plan.md`, `incident-response-plan.md`, `key-management-runbook.md`

---

## 1. Purpose

Define who may access what, how authentication works (including **MFA**), and how privileged access is granted, reviewed, and revoked.

---

## 2. Roles (current)

| Role | Who | Privileges |
|------|-----|------------|
| **Founder / Admin** | Ali Niazi Ghadim | Full admin on company systems; protocol deployer/owner on Sepolia (Phase 1) |
| **Collaborator** | None by default | Least privilege if added later |
| **Vendor** | Counsel, auditors, hosts | Time-limited, scoped access only |
| **Public** | Internet users | Public site and verified contract read-only data |

When the team grows, split **Engineering**, **Ops**, and **Admin** roles — do not share the founder password.

---

## 3. Authentication standards

| Control | Requirement |
|---------|-------------|
| Passwords | Unique per service; minimum 12+ characters or passphrase; stored in password manager |
| Password manager | Required (1Password / Bitwarden / Apple Keychain enterprise-equivalent) |
| MFA | **Required** on all accounts listed in §4 |
| MFA type | Prefer TOTP app or **hardware security key (FIDO2)**; SMS only if no alternative |
| Recovery codes | Printed/offline; not in screenshots cloud albums |
| Biometrics | Device unlock OK; not a substitute for MFA on cloud admins |

---

## 4. MFA requirements (mandatory list)

Enable MFA on at least:

| System | MFA required |
|--------|--------------|
| Primary email | Yes |
| Git hosting | Yes |
| Domain registrar + DNS | Yes |
| Site host (e.g. Netlify) | Yes |
| Cloud providers (if any) | Yes |
| Password manager | Yes (or strong master + device trust per vendor guidance) |
| Apple/Google ID tied to devices | Yes |
| Exchange / brokerage (if any) | Yes |
| Company banking (when opened) | Yes |

**Exception logging:** If a vendor lacks MFA, document risk and minimise data held there.

---

## 5. Privileged access management

### 5.1 Privileged credential inventory (maintain this list)

| Privilege | Identifier / account | MFA | Storage | Review date |
|-----------|----------------------|-----|---------|-------------|
| Sepolia deployer key | **[TBD — do not paste key]** | N/A (key) | Offline / hardware | |
| Git admin | **[TBD]** | Y/N | Password manager | |
| DNS / domain | **[TBD]** | Y/N | Password manager | |
| Hosting admin | **[TBD]** | Y/N | Password manager | |
| Email admin | **[TBD]** | Y/N | Password manager | |

### 5.2 Rules for privileged access

| Rule | Detail |
|------|--------|
| No sharing | No shared “team” passwords |
| Just-in-time | Create API tokens only when needed; set expiry; revoke after use |
| Scope tokens | Read-only unless write required |
| Hardware for keys | Prefer hardware wallet for high-impact chain transactions |
| Dual control (future) | Multisig for mainnet treasury / emergency — Phase 2 governance docs |
| Review | Quarterly access review (even if solo: confirm MFA still on) |

### 5.3 Joiner / mover / leaver (when team exists)

| Event | Action |
|-------|--------|
| Joiner | Least-privilege account; MFA before repo access |
| Mover | Recheck role permissions |
| Leaver | Same day: revoke git, cloud, email forwarding, wallet allowances, API keys |

---

## 6. Source code access

| Control | Requirement |
|---------|-------------|
| Default visibility | Private for protocol repos |
| Branch protection | Enable when ≥2 people; require review if possible |
| Secrets | GitHub Actions secrets / local env only — never commit |
| Deploy keys | Read-only where possible; rotate if laptop lost |
| Forks | Do not fork private repos to personal accounts with sync of secrets |

---

## 7. Cloud and hosting access controls

| Control | Requirement |
|---------|-------------|
| Admin count | Keep to minimum (founder + documented backup person if any) |
| Environment separation | Separate project/site for experiments vs public Goldbit site if practical |
| Deploy permissions | Limit who can trigger production deploys |
| Logs | Retain login/audit logs where vendor provides them |
| Compromised session | Revoke sessions/tokens; rotate password + MFA |

---

## 8. Wallet and chain access control

| Control | Requirement |
|---------|-------------|
| Who can deploy | Founder only (Phase 1) unless written delegation |
| Who can pause | EmergencyController owner — founder Phase 1; Guardian Safe when migrated |
| Who holds allocation wallets | Per `TOKEN_CUSTODY_PLAN.md` — founder-controlled until changed |
| Public RPC | Fine for reads; do not embed private keys in front-end |
| Browser extensions | Minimise; separate browser profile for ops if helpful |

---

## 9. Physical and device access

| Control | Requirement |
|---------|-------------|
| Lost phone/laptop | Remote wipe if available; rotate credentials; see incident plan |
| Public computers | Do not access admin or wallets |
| Visitors | No unsupervised access to unlocked founder devices |

---

## 10. Access request / approval (lightweight)

Even solo, record:

```text
Date | System | Access level | Reason | Approved by | Revoke by
```

Vendors (auditors, counsel) get **time-boxed** access and a revoke date.

---

## 11. Enforcement

Violations (shared seeds, committed keys, disabled MFA on critical accounts) are **security incidents** — follow `incident-response-plan.md`.

---

## 12. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial access control policy |
