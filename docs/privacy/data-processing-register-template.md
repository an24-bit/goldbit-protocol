# Goldbit Ltd — Data Processing Register (ROPA) Template

**DRAFT TEMPLATE — FOR LEGAL COUNSEL REVIEW**  
**Not legal advice · Complete before / as processing begins · No claim of current filings**

| Field | Value |
|-------|-------|
| **Company (Controller)** | Goldbit Ltd · Companies House **17298438** |
| **Version** | 0.1 Draft template |
| **Date** | 11 July 2026 |
| **UK GDPR** | Record of processing activities concept (Art. 30-style) |

---

## Current-state assumption

**No rows are marked “Active” for customer personal data.**  
When processing starts, add a row per activity and set Status = Active.

---

## 1. How to use this register

1. Add one row (or section) per **processing activity**.  
2. Fill every column; use **TBD** only temporarily.  
3. Confirm **lawful basis** with counsel before go-live.  
4. Review when vendors, purposes, or products change.  
5. Keep this register internal; it is not a public privacy notice.

---

## 2. Lawful basis codes (copy from privacy framework)

| Code | Meaning |
|------|---------|
| LB-CONSENT | Consent |
| LB-CONTRACT | Contract |
| LB-LEGAL | Legal obligation |
| LB-VITAL | Vital interests |
| LB-PUBLIC | Public task |
| LB-LEGIT | Legitimate interests (complete LIA) |
| SC-TBD | Special category — counsel required |

---

## 3. Register table (template)

| ID | Status | Processing activity | Purpose | Data subjects | Personal data categories | Source | Lawful basis (placeholder) | Recipients / processors | Transfer outside UK? | Retention ref | Security measures (summary) | Owner | Last reviewed |
|----|--------|---------------------|---------|---------------|--------------------------|--------|----------------------------|-------------------------|----------------------|---------------|----------------------------|-------|---------------|
| DP-00 | **Inactive — example** | *Example only — delete when real rows exist* | — | — | — | — | — | — | — | — | — | — | — |
| DP-01 | **Not started** | Website contact form | Respond to enquiries | Website visitors | Name, email, message | Individual | **LB-LEGIT** or **LB-CONSENT** — TBD | Email host **[TBD]** | **[TBD]** | RET-01 | TLS; access control | Founder | 11 Jul 2026 |
| DP-02 | **Not started** | Marketing / waitlist | Product updates | Prospective users | Email, name (optional) | Individual | **LB-CONSENT** — TBD | ESP **[TBD]** | **[TBD]** | RET-02 | Consent log; unsubscribe | Founder | 11 Jul 2026 |
| DP-03 | **Not started** | Customer account | Provide live service | Customers | Identity, contact, credentials | Individual | **LB-CONTRACT** — TBD | Hosting **[TBD]** | **[TBD]** | RET-03 | Auth; encryption | Founder | 11 Jul 2026 |
| DP-04 | **Not started** | KYC / CDD | Customer due diligence | Customers | Identity docs, address, verification results | Individual + vendor | **LB-LEGAL** / **LB-CONTRACT** — TBD | KYC vendor **[TBD]** | **[TBD]** | RET-04 | Vendor DPA; access logs | MLRO TBD | 11 Jul 2026 |
| DP-05 | **Not started** | Sanctions / PEP screening | Screening | Customers | Name, DOB, screening outcome | Individual + lists | **LB-LEGAL** — TBD | Screening vendor **[TBD]** | **[TBD]** | RET-05 | Vendor DPA | MLRO TBD | 11 Jul 2026 |
| DP-06 | **Not started** | Transaction monitoring | Fraud / AML monitoring | Customers | Activity data linked to ID | Systems | **LB-LEGAL** / **LB-LEGIT** — TBD | Monitoring tool **[TBD]** | **[TBD]** | RET-06 | Access control | MLRO TBD | 11 Jul 2026 |
| DP-07 | **Not started** | Support | Customer support | Customers | Contact + ticket content | Individual | **LB-CONTRACT** / **LB-LEGIT** — TBD | Helpdesk **[TBD]** | **[TBD]** | RET-07 | Access control | Founder | 11 Jul 2026 |
| DP-08 | **Not started** | Security logging | Secure systems | Users / staff | IP, device, auth events | Automated | **LB-LEGIT** — TBD | Hosting / SIEM **[TBD]** | **[TBD]** | RET-08 | Log integrity | Founder | 11 Jul 2026 |
| DP-09 | **Not started** | Investor / shareholder admin | Company law / fundraising | Investors | Identity, contact, holdings | Individual | **LB-LEGAL** / **LB-CONTRACT** — TBD | Law firm / cap table **[TBD]** | **[TBD]** | RET-10 | Confidentiality | Founder | 11 Jul 2026 |
| DP-10 | **Not started** | Staff / contractor HR | Employment / contracts | Staff | Identity, bank, right to work | Individual | **LB-CONTRACT** / **LB-LEGAL** — TBD | Payroll **[TBD]** | **[TBD]** | RET-11 | HR access limits | Founder | 11 Jul 2026 |

Add rows DP-11+ as needed. Mark obsolete rows **Retired** with date — do not silently delete history.

---

## 4. Processor / vendor sub-register (template)

| Vendor | Service | Personal data shared | DPA signed? (Y/N/TBD) | Location of processing | Transfer tool | Exit / deletion terms reviewed? | Owner |
|--------|---------|----------------------|------------------------|------------------------|---------------|---------------------------------|-------|
| **[TBD]** | Hosting | **[TBD]** | TBD | **[TBD]** | **[TBD]** | TBD | Founder |
| **[TBD]** | Email / ESP | Email, name | TBD | **[TBD]** | **[TBD]** | TBD | Founder |
| **[TBD]** | KYC provider | ID documents | TBD | **[TBD]** | **[TBD]** | TBD | MLRO TBD |
| **[TBD]** | Analytics | IP / online identifiers | TBD | **[TBD]** | **[TBD]** | TBD | Founder |

**Do not onboard a processor that handles personal data without a written contract meeting UK GDPR processor requirements (counsel to supply wording).**

---

## 5. Legitimate interests assessment (LIA) stub

When using **LB-LEGIT**, complete a short LIA and store with this register:

| LIA field | Content |
|-----------|---------|
| Activity ID | DP-XX |
| Interest pursued | **[TBD]** |
| Necessity | **[TBD]** |
| Balancing test (impact on individuals) | **[TBD]** |
| Opt-out / safeguards | **[TBD]** |
| Decision / date | **[TBD]** |
| Reviewer | **[TBD]** |

---

## 6. Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 Draft | 11 July 2026 | Empty future-ready ROPA template |

**Approval:** Not approved — DRAFT TEMPLATE ONLY
