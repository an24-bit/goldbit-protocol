# Goldbit Ltd — Privacy Framework

**DRAFT — FOR LEGAL COUNSEL / DPO REVIEW**  
**Not legal advice · Not a public privacy notice · No legal claims of compliance**

| Field | Value |
|-------|-------|
| **Company** | Goldbit Ltd · Companies House **17298438** |
| **Version** | 0.1 Draft |
| **Date** | 11 July 2026 |
| **Focus** | UK GDPR / Data Protection Act 2018 (framework only) |
| **Status** | Future-ready template — **not adopted** |

---

## Current-state assumption

| Assumption | Status |
|------------|--------|
| Personal data collected by Goldbit Ltd as controller | **None assumed for this draft** |
| Customer accounts / KYC files | **None** |
| Live product collecting user data | **None** |
| Network | **Sepolia testnet only** |

If the live website, waitlist, analytics, or email already collect personal data in practice, **this assumption must be corrected** and a public privacy notice drafted with counsel. This folder does **not** claim that zero processing occurs in the real world — it plans for a clean, documented future state.

---

## 1. Purpose

This framework describes how Goldbit Ltd **intends** to approach personal data protection when it processes personal data. Related templates:

| Document | Role |
|----------|------|
| `data-retention-policy.md` | How long to keep data; deletion |
| `data-processing-register-template.md` | Record of processing activities (ROPA) template |
| `subject-access-request-process.md` | Handling access and related rights |

---

## 2. Roles (placeholders)

| Role | Intended holder | Notes |
|------|-----------------|-------|
| **Controller** | Goldbit Ltd | Confirm with counsel for each processing activity |
| **Data Protection Lead / DPO** | **[TBD — name]** | Appoint if legally required or voluntarily |
| **Processors** | **[TBD — vendors]** | Hosting, email, KYC vendors, analytics — list when used |
| **Founder contact** | Ali Niazi Ghadim | gulf947@googlemail.com · 07886 615071 |

---

## 3. UK GDPR principles (checklist)

Goldbit intends to process personal data in line with these principles **when processing begins**:

| Principle | Intended application |
|-----------|----------------------|
| Lawfulness, fairness, transparency | Lawful basis identified; privacy information given |
| Purpose limitation | Collect only for stated purposes |
| Data minimisation | Only data needed for the purpose |
| Accuracy | Keep data accurate; allow correction |
| Storage limitation | Follow retention schedule; delete when due |
| Integrity and confidentiality | Technical and organisational security measures |
| Accountability | Policies, records, contracts, training |

**No claim** is made that Goldbit currently meets these principles in a live programme.

---

## 4. Lawful basis placeholders

For each future processing activity, counsel must confirm **one or more** lawful bases under UK GDPR Article 6 (and Article 9 if special category data).

| Code | Lawful basis (Art. 6) | Typical future use (examples only) |
|------|----------------------|-------------------------------------|
| **LB-CONSENT** | Consent | Marketing emails (if used); non-essential cookies |
| **LB-CONTRACT** | Contract | Providing a contracted live service to a customer |
| **LB-LEGAL** | Legal obligation | AML record-keeping **if** legally required |
| **LB-VITAL** | Vital interests | Rarely applicable — **[TBD]** |
| **LB-PUBLIC** | Public task | Unlikely for private company — **[TBD]** |
| **LB-LEGIT** | Legitimate interests | Security logs; fraud prevention; B2B investor CRM — **LIA required** |

### Special category / criminal data

| Code | Basis area | Placeholder |
|------|------------|-------------|
| **SC-TBD** | Art. 9 / Schedule conditions | **Do not process** unless counsel confirms necessity and condition |

**Rule:** Do not select a lawful basis in production materials until counsel confirms.

---

## 5. Categories of data (future inventory)

| Category | Examples | Collected today? |
|----------|----------|------------------|
| Identity | Name, DOB, ID documents | **No (assumed)** |
| Contact | Email, phone, address | **No (assumed)** |
| KYC / AML | ID checks, sanctions results | **No** |
| Financial | Payment details, wallet addresses linked to identity | **No** |
| Technical | IP, device, logs | **Verify** if site analytics exist |
| Marketing | Preferences, waitlist | **Verify** if forms exist |
| Investor | Shareholder details | Separate corporate process — counsel |

---

## 6. Data subject rights (overview)

When Goldbit is a controller for personal data, individuals may exercise rights including:

| Right | Future handling |
|-------|-----------------|
| Access (SAR) | See `subject-access-request-process.md` |
| Rectification | Correct inaccurate data |
| Erasure | Where applicable; see retention/deletion policy |
| Restriction | Temporary limits on processing |
| Portability | Where lawful basis/contract or consent and technically feasible |
| Objection | Including to direct marketing |
| Withdraw consent | Where processing is consent-based |

Response target: **without undue delay** and within **one month** (extensions per UK GDPR — counsel to confirm process).

---

## 7. Security (organisational / technical — draft)

| Measure | Intent |
|---------|--------|
| Access control | Need-to-know; unique accounts |
| Encryption | In transit (TLS); at rest where feasible |
| Vendors | Contracts / DPAs before processor use |
| Secrets | No personal data or keys in public repos |
| Breach readiness | Detect → contain → assess → notify if required |

**Breach notification:** If a personal data breach occurs once processing exists, assess UK GDPR notification duties (e.g. ICO / individuals). **Process TBD with counsel.**

---

## 8. International transfers (placeholder)

| Item | Status |
|------|--------|
| Transfers outside UK | **[TBD]** |
| Transfer mechanism | Adequacy / IDTA / Addendum / other — **counsel** |
| Processor locations | List in ROPA when vendors engaged |

---

## 9. Cookies and website (placeholder)

| Item | Action before go-live |
|------|----------------------|
| Cookie banner / preferences | **[TBD]** if non-essential cookies |
| Analytics | Prefer privacy-preserving or consented tools |
| Public privacy notice | Publish URL **[TBD]** after counsel review |

---

## 10. Governance

| Activity | Cadence |
|----------|---------|
| Review this framework | At least annually or on product change |
| Update ROPA | When new processing starts |
| Training | Before staff handle personal data |
| Counsel review | Before public notice or KYC go-live |

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 Draft | 11 July 2026 | Initial future-ready framework |

**Approval:** Not approved — DRAFT ONLY
