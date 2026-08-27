# Goldbit Ltd — Data Retention Policy

**DRAFT — FOR LEGAL COUNSEL REVIEW**  
**Not legal advice · No claim of current compliance · Templates for future use**

| Field | Value |
|-------|-------|
| **Company** | Goldbit Ltd · Companies House **17298438** |
| **Version** | 0.1 Draft |
| **Date** | 11 July 2026 |
| **Related** | `privacy-framework.md`, `data-processing-register-template.md` |

---

## Current-state assumption

Goldbit Ltd is assumed to hold **no customer personal data files** at the date of this draft. Retention schedules below apply **when** personal data is collected.

If any live systems already store personal data (email inbox, waitlist sheet, analytics), inventory them immediately and apply deletion/retention with counsel.

---

## 1. Purpose

This policy sets **how long** Goldbit Ltd intends to keep personal data and **how** it will be deleted or anonymised when no longer needed.

---

## 2. Principles

1. Keep personal data only as long as needed for the stated purpose **or** a legal retention duty.  
2. Prefer **deletion** or **irreversible anonymisation** when the retention period ends.  
3. Different data types may have different periods — do not use “keep forever.”  
4. All periods below are **PLACEHOLDERS** until counsel confirms statutory minimums.

---

## 3. Retention schedule (PLACEHOLDERS)

| Ref | Data category | Example records | Retention period (PLACEHOLDER) | Trigger start | Lawful basis placeholder | Disposal method |
|-----|---------------|-----------------|--------------------------------|---------------|--------------------------|-----------------|
| RET-01 | Website enquiries | Contact form messages | **[TBD: e.g. 12 months]** after last contact | Last meaningful contact | LB-LEGIT / LB-CONSENT | Delete from inbox/CRM |
| RET-02 | Marketing / waitlist | Email list | Until **withdrawn** or **[TBD: e.g. 24 months]** inactivity | Signup / last engagement | LB-CONSENT | Delete / suppress |
| RET-03 | Customer account profile | Name, contact, prefs | **[TBD: duration of relationship + X months]** | Account closure | LB-CONTRACT | Delete account + backups per schedule |
| RET-04 | KYC / CDD documents | ID images, verification reports | **[TBD: often 5 years after end of relationship under MLR — CONFIRM]** | End of business relationship | LB-LEGAL | Secure delete; certify if vendor |
| RET-05 | Sanctions / PEP screening logs | Hit/no-hit logs | Align with RET-04 or **[TBD]** | Screening date / relationship end | LB-LEGAL | Secure delete |
| RET-06 | Transaction / activity logs linked to identity | Account activity | **[TBD: align AML + tax advice]** | Transaction date / relationship end | LB-LEGAL / LB-CONTRACT | Delete or anonymise |
| RET-07 | Support tickets | Helpdesk threads | **[TBD: e.g. 24 months]** after closed | Ticket closed | LB-LEGIT / LB-CONTRACT | Delete |
| RET-08 | Security logs (IP, access) | Auth / firewall logs | **[TBD: e.g. 90–180 days]** unless incident | Log creation | LB-LEGIT | Automated purge |
| RET-09 | Incident / breach records | Investigation files | **[TBD: e.g. 3–6 years]** | Incident closed | LB-LEGAL / LB-LEGIT | Secure archive then delete |
| RET-10 | Investor / shareholder data | Cap table, IDs if collected | **[TBD: Companies Act / tax — counsel]** | Cease to be shareholder + statutory period | LB-LEGAL | Per corporate retention |
| RET-11 | Staff / contractor HR | Contracts, right to work | **[TBD: statutory employment periods]** | End of engagement | LB-LEGAL / LB-CONTRACT | HR secure delete |
| RET-12 | CCTV / biometrics | N/A planned | **Do not collect** unless policy rewritten | — | — | — |

**Counsel must replace every [TBD] before adoption.**

---

## 4. Deletion procedures

### 4.1 Standard deletion (when live)

| Step | Action |
|------|--------|
| 1 | Identify records due for deletion (monthly retention job or register review) |
| 2 | Confirm no legal hold / ongoing dispute / SAR in progress |
| 3 | Delete from primary systems |
| 4 | Delete or overwrite from backups according to backup cycle **[TBD: e.g. within 90 days]** |
| 5 | Instruct processors in writing to delete (and get confirmation) |
| 6 | Log deletion: what, when, who, system |
| 7 | Update ROPA / inventory if category retired |

### 4.2 Secure deletion standards (draft)

| Media | Intent |
|-------|--------|
| Cloud databases | Hard delete (not only UI hide); empty trash |
| Files / ID scans | Permanent delete; avoid uncontrolled downloads |
| Email | Delete threads; check cloud trash |
| Backups | Schedule expiry; do not restore deleted personal data into live systems without review |
| Paper (if any) | Cross-cut shred |

### 4.3 Anonymisation alternative

Where statistics are needed, irreversibly anonymise so individuals are no longer identifiable. Pseudonymisation alone is **still personal data**.

### 4.4 Exceptions — legal hold

Do **not** delete if:

- Ongoing legal claim or regulatory enquiry  
- Explicit legal retention not yet expired  
- Active subject access or other rights request needing the data  

Document the hold: reason, owner, review date.

---

## 5. Backup and disaster recovery

| Topic | Placeholder rule |
|-------|------------------|
| Backup frequency | **[TBD]** |
| Backup retention | **[TBD — must not indefinitely defeat deletion]** |
| Restoration | Restored personal data must re-enter retention schedule |

---

## 6. Roles

| Role | Responsibility |
|------|----------------|
| Data Protection Lead | Own schedule; approve exceptions |
| System owners | Execute technical deletion |
| Processors | Delete on instruction |
| Founder (current) | Ensure no informal “keep everything” practice |

---

## 7. Review

Review this schedule **at least annually** and when launching KYC, payments, or new vendors.

---

## 8. Document control

| Version | Date | Change |
|---------|------|--------|
| 0.1 Draft | 11 July 2026 | Initial retention + deletion template |

**Approval:** Not approved — DRAFT ONLY
