# Goldbit Ltd — Information Security Policy

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Scope:** Founder-led startup · **Sepolia testnet only** · no mainnet · no live customer funds  

**Disclaimer:** Internal security baseline. Not a certification, audit report, or claim that systems are impregnable. Complements (does not replace) `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md` and custody docs.

---

## 1. Purpose

Protect Goldbit’s:

- Private keys and wallet material  
- Source code and deployment credentials  
- Cloud / hosting accounts  
- Business email and documents  
- Integrity of Sepolia deployments and public communications  

---

## 2. Current operating assumptions

| Assumption | Status |
|------------|--------|
| Network | **Sepolia only** |
| Customer deposits / custody of user funds | **None** |
| Team size | **Founder-led** (solo unless stated) |
| External security audit | **Not completed** |
| Mainnet | **Not deployed** |

---

## 3. Security principles

1. **Least privilege** — access only what is needed.  
2. **No secrets in git** — keys and `.env` stay out of source control.  
3. **MFA everywhere possible** — see §6 and `access-control-policy.md`.  
4. **Sepolia ≠ production money** — still treat deployer keys seriously (reputation + future mainnet habits).  
5. **Mainnet is a hard gate** — no mainnet until audit + written go/no-go.  
6. **Assume compromise** — know how to rotate, pause, and recover (`incident-response-plan.md`, `backup-recovery-plan.md`).

---

## 4. Wallet security

### 4.1 Wallet types (founder-led)

| Wallet role | Intended use | Storage |
|-------------|--------------|---------|
| **Deployer / ops EOA** | Sepolia deploys, owner actions | Hot or warm — minimise balance; prefer hardware for high-impact actions |
| **Treasury / allocation (future)** | GBIT buckets when segregated | Hardware wallet; see custody docs |
| **Personal founder wallet** | Separate from protocol ops | Never reuse protocol deployer seed |
| **Test throwaway** | Local Hardhat / experiments | Disposable; never fund with real value |

### 4.2 Rules

| Rule | Requirement |
|------|-------------|
| Seed phrases | Offline; never photo’d to cloud camera roll; never in Slack/email/git |
| Private keys | Not committed; not pasted into web “validators” |
| Browser wallets | Not for long-term custody of significant GBIT or mainnet keys |
| Approvals | Revoke unused token approvals on any wallet that touches public dApps |
| Separation | Do not mix personal funds and protocol deployer keys |

### 4.3 Hardware wallet guidance

| Topic | Guidance |
|-------|----------|
| **When required** | Before **mainnet**; strongly recommended now for any wallet holding meaningful testnet GBIT allocations or future treasury roles |
| **Device** | Reputable hardware wallet (e.g. Ledger / Trezor-class); buy from manufacturer, not resellers of uncertain origin |
| **Setup** | Generate seed **on device**; write seed on paper/metal; verify backup by recovery test on blank device if available |
| **PIN / passphrase** | Strong PIN; optional passphrase only if founder fully understands brick risk |
| **Firmware** | Keep updated via official tools only |
| **Phishing** | Never enter seed into a computer/phone app that asks for all words in a webpage |
| **Multisig (future)** | Guardian / Governance Safes — follow `docs/governance/*` when activated |

### 4.4 Sepolia-specific note

Sepolia ETH and test GBIT have no mainnet value, but **key hygiene habits** transfer to mainnet. Compromised deployer keys can still disrupt testnet state, governance, or public trust.

---

## 5. Source code protection

| Control | Requirement |
|---------|-------------|
| Repository access | Private repos for protocol and secrets-adjacent tooling; least privilege collaborators |
| Secrets scanning | Do not commit `.env`, keystores, `*.private.env`, mnemonic files |
| `.gitignore` | Keep env and key paths ignored; review before commits |
| Dependencies | Prefer pinned versions; review new packages; avoid unknown install scripts |
| PR / change control | Even solo: meaningful commit messages; tag releases before deploys |
| Forks / copies | Do not push production keys to laptops without disk encryption |
| Backups of code | Git remote + periodic export per `backup-recovery-plan.md` |

---

## 6. MFA requirements (summary)

**Mandatory MFA** on:

- Git hosting (GitHub/GitLab/etc.)  
- Email (Google/Microsoft)  
- Domain registrar & DNS  
- Cloud / hosting (Netlify, Vercel, AWS, etc.)  
- Crypto exchange accounts (if any)  
- Password manager  

Prefer **authenticator app or hardware security key** over SMS where available.

Detail: `access-control-policy.md`.

---

## 7. Cloud and SaaS access

| Control | Requirement |
|---------|-------------|
| Account ownership | Company or founder accounts documented; recovery codes stored offline |
| Sharing | No shared passwords; use proper invites |
| Admin rights | Founder only unless delegated in writing |
| Sessions | Log out shared machines; revoke lost-device sessions |
| Billing alerts | Enable to detect account takeover |

Detail: `access-control-policy.md`.

---

## 8. Privileged access management (PAM) — lightweight

For a solo founder, “PAM” means **conscious handling of powerful credentials**:

| Privilege | Examples | Rule |
|-----------|----------|------|
| Contract owner / governance | Deployer EOA, future Safe | Hardware where possible; timelock awareness; pause readiness |
| Cloud admin | Hosting, DNS | MFA; unique password; limited API tokens |
| Repo admin | Force-push, secrets | Avoid force-push to main; protect main branch if collaborators join |
| Email admin | Password resets | MFA; recovery codes offline |

No standing “break-glass” shared admin password. Break-glass = offline recovery codes + hardware wallet seed backups.

---

## 9. Endpoint security (founder device)

| Control | Requirement |
|---------|-------------|
| Disk encryption | FileVault / BitLocker / LUKS enabled |
| OS updates | Apply promptly |
| Malware | Avoid pirated software; caution on browser extensions |
| Screen lock | Short timeout |
| Backups | Encrypted; see backup plan |

---

## 10. Related documents

| Doc | Path |
|-----|------|
| Access control | `docs/security/access-control-policy.md` |
| Backup & recovery | `docs/security/backup-recovery-plan.md` |
| Incident response | `docs/security/incident-response-plan.md` |
| Guardian IR (protocol) | `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md` |
| Token custody | `docs/governance/TOKEN_CUSTODY_PLAN.md` |

---

## 11. Exceptions and review

- Exceptions: founder written note (what, why, expiry).  
- Review: at least **every 6 months**, before mainnet, and after any incident.

---

## 12. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial founder-led Sepolia security policy |
