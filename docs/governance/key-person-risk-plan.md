# Goldbit Ltd — Key Person Risk Plan

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Status:** Active planning doc — **no investors assumed**

**Related:** `founder-governance.md`, `docs/security/backup-recovery-plan.md`, `docs/compliance/risk-framework.md` (K-01 / K-02)

---

## 1. Purpose

Reduce the chance that Goldbit Ltd fails, stalls permanently, or loses critical assets because the **founder is incapacitated, unreachable, or permanently unavailable**.

---

## 2. Key person identification

| Key person | Why critical |
|------------|--------------|
| **Ali Niazi Ghadim** | Sole operator: company decisions, Sepolia deployer/owner powers, counsel/investor relationships, documentation, keys/MFA |

No secondary executive is assumed. Future hires/advisors should be added to this table when real.

---

## 3. Risk scenarios

| ID | Scenario | Impact | Likelihood (solo stage) |
|----|----------|--------|-------------------------|
| KP-1 | Short illness / travel offline (days) | Delayed responses; site/ops unchanged | Medium |
| KP-2 | Extended incapacity (weeks+) | Raise/legal/audit stall; incident response weak | Medium |
| KP-3 | Permanent absence / death | Company may become inert; keys risk | Low–Medium |
| KP-4 | Burnout / voluntary stop | Project freeze | Medium |
| KP-5 | Simultaneous device + access loss | Lockout from email/git/hosting | Medium |

---

## 4. Critical asset map

| Asset | Location / system | Recoverable without founder memory? | Action if gap |
|-------|-------------------|-------------------------------------|---------------|
| Company bank (when opened) | **[TBD]** | **[TBD]** | Dual access or instructions with solicitor |
| Email | gulf947@googlemail.com | Recovery codes offline? | Print MFA recovery |
| Git hosting | **[TBD]** | Recovery codes + spare admin? | Add documented break-glass later |
| Domain / DNS | **[TBD]** | | MFA + offline codes |
| Hosting (Netlify etc.) | **[TBD]** | | Same |
| Password manager | **[TBD]** | Emergency kit? | Create emergency kit |
| Sepolia deployer key / seed | Offline | Only if seed backup exists | Per security policy |
| Hardware wallet seeds | Offline | Same | Never cloud |
| Counsel contact | Richardson Lissack (Pete Chapman) — quote held | Yes if written | Keep email thread accessible |
| Document corpus | Goldbit-Documents + repo | Yes if devices/backups exist | Weekly backup |
| Companies House auth code | **[TBD]** | | Store securely offline |

---

## 5. Succession planning (tiers)

### Tier 0 — Prevention (now)

- Security baseline (`docs/security/`)  
- Decision log for material choices  
- Capital / risk / AML drafts so others can understand intent  
- No single cloud album of seeds  

### Tier 1 — Soft succession (trusted contact)

Appoint a **Trusted Contact** (not necessarily a director):

| Duty | Scope |
|------|-------|
| Notify | Counsel, hosting support, close family as appropriate |
| Locate | Sealed instructions envelope / encrypted drive instructions |
| Not authorised | Spend company money or move protocol keys **unless** power of attorney / director appointment says so |

Trusted Contact name: **[TBD]**  
Relationship: **[TBD]**  
Contact: **[TBD]**

### Tier 2 — Legal succession

| Instrument | Purpose | Status |
|------------|---------|--------|
| Will / estate plan | Shares in Goldbit Ltd pass per will | **[TBD — personal legal advice]** |
| Lasting power of attorney (personal) | If founder wants someone to act if incapacitated | **[TBD]** |
| Second director | Can file/act at Companies House | Optional — see board options |
| Shareholder agreements | Only if multiple shareholders exist | **Not assumed** |

### Tier 3 — Protocol continuity

| Item | Plan |
|------|------|
| Phase 1 owner EOA | Document pause steps; seed backup; incident plan |
| Phase 2 multisigs | Multiple signers reduce single-key death spiral — implement before mainnet value |
| Public comms | Pre-draft “service paused / founder unavailable” note — factual only |

---

## 6. Sealed instructions pack (create offline)

Store **offline** (not in public git):

```text
1. List of critical accounts (no passwords in the same envelope as seeds)
2. Where password manager emergency kit is
3. Where MFA recovery codes are
4. Counsel email + “if incapacitated, contact…”
5. Location of hardware wallet devices (not PINs + seeds together)
6. Instruction: do NOT enter seeds into websites
7. Link to this plan path on an encrypted drive copy of the docs repo
```

Review pack every **6 months**.

---

## 7. Interim operating rules if founder offline > 7 days

| If Trusted Contact confirms unavailability | Then |
|--------------------------------------------|------|
| Public site | Leave up unless security incident; no new product claims |
| Fundraising | Pause new commitments |
| PASS / FCA | Do not attend meetings without briefing; request postponement |
| Protocol | Do not deploy; pause only if pre-authorised playbook + key access exists |
| Spend | No new vendors |

---

## 8. Mitigation roadmap

| Priority | Action | Timing |
|----------|--------|--------|
| P0 | MFA recovery codes offline for email + git + DNS + host | This week |
| P0 | Confirm seed backups exist and are readable | This month |
| P1 | Name Trusted Contact + share sealed pack location | This quarter |
| P1 | Encrypted full docs backup tested | Quarterly |
| P2 | Consider second director or advisor with limited authority | If funded / complexity rises |
| P2 | Multisig migration before mainnet value | Pre-mainnet |
| P3 | Personal will / LPA advice | Personal timeline |

---

## 9. Communication template (Trusted Contact → counsel)

```text
Subject: Goldbit Ltd — founder unavailable (confidential)

I am [name], the Trusted Contact named by Ali Niazi Ghadim for Goldbit Ltd.
Ali is currently unreachable / incapacitated as of [date].
Please advise on urgent corporate steps. I do not have authority to move
protocol keys unless separately documented.
```

---

## 10. Review cadence

| Trigger | Action |
|---------|--------|
| Semi-annual | Test backups; refresh sealed pack |
| Before travel | Confirm Trusted Contact availability |
| Before mainnet | Re-rate KP risks; multisig mandatory discussion |
| After any SEV-1/2 | Update asset map |

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial key-person risk plan (solo founder, no investors assumed) |
