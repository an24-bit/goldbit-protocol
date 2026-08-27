# Goldbit Ltd — Founder Governance

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner:** Ali Niazi Ghadim, Founder  
**Status:** Corporate governance baseline — **documentation only**

**Important distinctions**

| Layer | This document | Related protocol docs |
|-------|---------------|------------------------|
| **Company** | Who decides for Goldbit Ltd (shares, spend, hires, counsel) | — |
| **Protocol (on-chain)** | — | `AUTHORITY_MATRIX.md`, Guardian/Governance Safe specs |

**Assumptions:** Solo founder today · **no investors assumed** · Sepolia only · no UK retail customers · no FCA authorisation claimed.

---

## 1. Governance principles

1. **Honesty over hype** — no FCA approval, returns, or asset-backing claims unless factually true and counsel-cleared.  
2. **Separation of doors** — company equity ≠ GBIT ≠ any future client product units.  
3. **Cash discipline** — do not fund legal/audit with unaffordable personal debt.  
4. **Legal clarity before PASS** — finalise regulatory position with counsel before FCA PASS meeting when possible.  
5. **Testnet humility** — Sepolia is not a live financial product.  
6. **Least privilege on-chain** — founder EOA powers are Phase 1; migrate carefully before mainnet.  
7. **Write it down** — material decisions recorded (date, decision, rationale).  
8. **Investors optional** — governance must work with **zero** external shareholders; adapt if/when investors join.

---

## 2. Current decision structure

| Authority | Who | Scope |
|-----------|-----|-------|
| **Sole director / founder** | Ali Niazi Ghadim | All company decisions not reserved by law to members |
| **Members / shareholders** | Founder (assumed 100% unless cap table says otherwise) | Special resolutions, articles changes — per Companies Act / articles |
| **External counsel** | Not engaged on retainer | Advisory when funded — does not run the company |
| **Protocol deployer / owner** | Founder EOA (Phase 1) | On-chain Ownable modules — see protocol authority matrix |

Confirm shareholdings against Companies House / cap table before relying on “100%” in any formal document.

---

## 3. Founder responsibilities

### 3.1 Company

| Area | Responsibility |
|------|----------------|
| Strategy | Set product and regulatory path (in vs out of perimeter) |
| Capital | Maintain capital plan; raise equity only when ready; no invented commits |
| Legal / compliance | Engage counsel when funded; keep PASS/gateway timing honest |
| Finance | Track runway; approve material spend |
| People | Hiring (when any); contractor oversight |
| Reputation | Public copy, site, investor materials |
| Records | Companies House filings, accounting, decision log |

### 3.2 Protocol / technology

| Area | Responsibility |
|------|----------------|
| Engineering integrity | Tests, Sepolia validation, no reckless mainnet |
| Keys | Wallet security, MFA, backups per `docs/security/` |
| Incident response | Incident Commander for SEV events |
| Documentation | Keep canonical truth docs aligned |

### 3.3 What the founder must not do

- Claim FCA authorisation or live UK product  
- Merge GBIT marketing with share offers carelessly  
- Deploy mainnet without audit gate  
- Ignore counsel advice on PASS timing without recorded reason  

---

## 4. Decision authorities (RACI-style)

**R** = Responsible · **A** = Accountable · **C** = Consulted · **I** = Informed  

| Decision | Founder | Counsel (when engaged) | Future board | Future investors |
|----------|---------|------------------------|--------------|------------------|
| Day-to-day ops / site | A/R | I | I | I |
| Engage counsel / audit firm | A/R | C | C (if board exists) | I |
| Equity raise terms | A/R | C | A (if board) | C (negotiating) |
| PASS meeting timing | A/R | C | C | I |
| Mainnet go/no-go | A/R | C | A/C | I |
| Protocol pause (Phase 1) | A/R | I | I | I |
| Articles / share issue | A/R + member votes as required | C | A | C |
| Public token sale | Default **no** unless counsel + formal decision | C | A | C |

Until a board exists, **Founder = Board** for practical purposes (subject to company law).

---

## 5. Decision log (template)

```text
Date | Decision | Options considered | Rationale | Amount £ | Reversible? | Recorded by
```

Use for: counsel engagement, audit selection, raise terms, mainnet, PASS deferral, material vendor contracts.

---

## 6. Succession (summary)

Full plan: `key-person-risk-plan.md`.

Minimum today:

- Offline recovery for MFA / password manager / seeds (per security docs)  
- Trusted person who can notify counsel/hosting if founder incapacitated  
- Documents accessible without founder memory alone  

---

## 7. Evolution path (no investors assumed)

| Stage | Governance shape |
|-------|------------------|
| **Now** | Founder-led; written principles + decision log |
| **After funding (if any)** | Optional board / advisors — see `board-structure-options.md` |
| **After vesting setup (if any)** | See `founder-vesting-template.md` |
| **Pre-mainnet** | Align company decisions with protocol multisig migration |

---

## 8. Related documents

| Doc | Path |
|-----|------|
| Board options | `docs/governance/board-structure-options.md` |
| Vesting template | `docs/governance/founder-vesting-template.md` |
| Key person risk | `docs/governance/key-person-risk-plan.md` |
| Protocol authority | `docs/governance/AUTHORITY_MATRIX.md` |
| Capital plan | `docs/business/capital-plan/` |
| Risk framework | `docs/compliance/risk-framework.md` |

---

## 9. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial founder governance baseline |
