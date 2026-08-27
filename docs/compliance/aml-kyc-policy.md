# Goldbit Ltd — Anti-Money Laundering (AML) & Know Your Customer (KYC) Policy

**DRAFT — FOR LEGAL COUNSEL REVIEW**  
**Not legal advice · Not an operational policy in force · Not FCA approval**

| Field | Value |
|-------|-------|
| **Company** | Goldbit Ltd · Companies House **17298438** |
| **Document type** | Draft AML / KYC policy framework |
| **Version** | 0.1 Draft |
| **Date** | 11 July 2026 |
| **Prepared by** | Ali Niazi Ghadim, Founder |
| **Status** | **DRAFT ONLY** — not adopted; not implemented; not customer-facing |
| **Next step** | Review and rewrite by qualified UK legal / compliance counsel before any adoption |

---

## Important notices (read first)

1. **This is a draft.** It is a planning document so counsel can see intended controls. It is **not** Goldbit’s adopted policy until signed off by counsel and (if required) the board.  
2. **Not legal advice.** Nothing in this document constitutes legal, regulatory, or compliance advice.  
3. **Current operating reality:** Goldbit Ltd currently has:

| Item | Current status |
|------|----------------|
| Customers | **None** |
| Customer deposits | **None** |
| Live onboarding process | **None** |
| Live UK financial product | **None** |
| Network | **Sepolia testnet only** |
| FCA authorisation | **Not obtained** |

4. **No claim of MLR registration or FCA authorisation** is made by this draft.  
5. Sections describing future controls use **“will” / “shall (when live)”** language. Until go-live, those controls are **not operating**.

---

## 1. Purpose and scope

### 1.1 Purpose

This draft policy sets out how Goldbit Ltd **intends** to identify customers, assess money-laundering and terrorist-financing (ML/TF) risk, screen for sanctions and politically exposed persons (PEPs), monitor activity, escalate suspicions, and retain records — **if and when** Goldbit offers a live service that requires such controls.

### 1.2 Scope (intended, when live)

| In scope (future, if applicable) | Out of scope today |
|----------------------------------|--------------------|
| Natural persons onboarded as customers of a Goldbit UK service | Sepolia testnet experimentation |
| Corporate customers (if ever offered) | Website visitors / waitlist only (no account funding) |
| Relevant staff, contractors, and agents | Equity investors in Goldbit Ltd shares (separate corporate process — counsel to advise) |

### 1.3 Regulatory context (placeholder for counsel)

Counsel should map this draft to applicable UK requirements as they stand at the time of adoption (for example Money Laundering Regulations, FSMA-related obligations if authorised, and any cryptoasset-specific rules). **This draft does not determine whether Goldbit is in scope.** Perimeter analysis is a separate legal exercise.

---

## 2. Policy statement

Goldbit Ltd will not knowingly facilitate money laundering, terrorist financing, sanctions evasion, or fraud.

**Until a live customer service exists:**

- Goldbit will **not** accept customer deposits  
- Goldbit will **not** operate customer onboarding  
- Goldbit will **not** hold customer money  

**If a live service is launched**, Goldbit will only onboard and serve customers in accordance with an **adopted** AML/KYC policy approved by counsel (and any required regulated partners’ standards).

---

## 3. Roles and responsibilities

### 3.1 Current phase (no customers)

| Role | Responsibility |
|------|----------------|
| **Founder** | Maintain this draft; ensure no informal “onboarding” of real customer funds; escalate any suspicious inbound approaches (e.g. requests to move illicit funds) to appropriate authorities if required — counsel to advise |
| **MLRO / Nominated Officer** | **Not appointed** — to be designated before any live customer service |
| **Board / directors** | Approve final policy before go-live (when applicable) |

### 3.2 Future phase (when live — DRAFT)

| Role | Intended responsibility |
|------|-------------------------|
| **Money Laundering Reporting Officer (MLRO) / Nominated Officer** | Own AML framework; receive internal SARs; decide external reporting; advise on high-risk cases |
| **Senior management / directors** | Set risk appetite; ensure resources; approve policy annually |
| **Customer-facing staff / contractors** | Perform CDD steps; refuse incomplete onboarding; escalate suspicions without tipping off |
| **IT / engineering** | Support secure storage of KYC data; access controls; audit logs |
| **All staff** | Complete AML training (when programme exists); report concerns to MLRO |

**Draft note:** Solo-founder stage means the Founder may temporarily hold multiple roles. Counsel should advise when segregation of duties and a named MLRO become mandatory or strongly advisable.

---

## 4. Risk-based approach (concepts)

Goldbit intends to apply a **risk-based approach**:

1. Assess inherent ML/TF risk of products, customers, geographies, and delivery channels  
2. Apply **simplified**, **standard**, or **enhanced** due diligence as appropriate  
3. Revisit risk when behaviour or circumstances change  

### 4.1 Illustrative risk factors (for counsel to refine)

| Higher risk indicators (examples) | Lower risk indicators (examples) |
|-----------------------------------|----------------------------------|
| Sanctions nexus; high-risk jurisdictions | UK resident with coherent ID and address |
| PEP status | Low-value, consistent activity within profile |
| Complex ownership / opaque corporates | Simple personal account, transparent source of funds where required |
| Reluctance to provide ID | Cooperative, verifiable documentation |
| Rapid unexplained volume changes | Activity matches declared purpose |

**Current residual risk to customers:** **None** — no customers.

---

## 5. Customer identification (CDD / KYC)

### 5.1 Current status

**No customer identification process is operating.** Waitlist or website forms, if any, are **not** KYC onboarding and must not be treated as CDD.

### 5.2 Intended CDD (when live — DRAFT)

Before providing a live regulated or otherwise in-scope service, Goldbit (or its designated compliance vendor / partner) **shall** identify and verify:

**For natural persons (standard CDD — draft minimum):**

| Element | Intended control |
|---------|------------------|
| Full legal name | Government-issued photo ID |
| Date of birth | As on ID / supporting docs |
| Residential address | Verifiable document or electronic verification |
| Nationality / citizenship | As collected and verified where required |
| Email / phone | Verified contact channels |
| Nature / purpose of relationship | Declared at onboarding |

**For legal entities (if ever offered):**

| Element | Intended control |
|---------|------------------|
| Corporate name and registration | Companies registry extract |
| Registered / trading address | Verified |
| Directors and beneficial owners (e.g. >25% — counsel to confirm threshold) | ID + ownership evidence |
| Nature of business | Described and risk-assessed |

### 5.3 Enhanced due diligence (EDD) — draft triggers

EDD **may** be required where risk is higher, for example:

- Customer is a **PEP** (or close associate / family member)  
- Sanctions or adverse media hits requiring investigation  
- High-risk jurisdiction links  
- Unusual source of wealth / funds  
- Complex structures without clear rationale  

EDD measures (draft examples): additional ID; source of wealth evidence; senior management approval; closer monitoring.

### 5.4 Inability to complete CDD

If CDD cannot be completed satisfactorily, Goldbit **shall not** establish the business relationship or perform the transaction (when live). Existing relationships (if any in future) should be terminated or restricted per counsel-approved procedures.

---

## 6. Onboarding controls

### 6.1 Current status

| Control | Status |
|---------|--------|
| Live customer onboarding | **Not active** |
| Acceptance of deposits | **Not active** |
| Account funding | **Not active** |

### 6.2 Intended onboarding sequence (when live — DRAFT)

1. Customer applies via approved channel  
2. Accept terms, privacy notice, risk warnings  
3. Collect CDD data and documents  
4. Run identity verification (manual and/or vendor)  
5. Run **sanctions** screening  
6. Run **PEP** screening  
7. Risk-rate customer (Low / Medium / High)  
8. Apply EDD if required; obtain approvals  
9. Only then enable service features that move value  
10. Record decision, timestamp, and reviewer  

### 6.3 Prohibited onboarding (draft)

Goldbit will not onboard (when live):

- Anonymous or obviously false identities  
- Persons on applicable sanctions lists (where prohibited)  
- Jurisdictions prohibited by policy / law (list TBD with counsel)  
- Customers who refuse CDD without valid exemption  

---

## 7. Sanctions screening

### 7.1 Current status

No customer sanctions screening is running because **there are no customers**.

### 7.2 Intended controls (when live — DRAFT)

| Control | Intent |
|---------|--------|
| **Screening point** | At onboarding and at defined intervals / event triggers |
| **Lists** | Applicable UK and international sanctions lists as advised by counsel / screening vendor |
| **Matches** | Potential matches investigated before onboarding or continued activity |
| **True matches** | Refuse / freeze / report as required by law — **counsel to specify process** |
| **Vendor** | Prefer regulated or reputable screening provider; document which lists are checked |

### 7.3 Ongoing sanctions obligation (concept)

Sanctions exposure can change after onboarding. Periodic re-screening and event-driven screening (name change, new jurisdiction, adverse media) should be defined before go-live.

---

## 8. Politically exposed persons (PEPs)

### 8.1 Current status

No PEP screening is operating (**no customers**).

### 8.2 Intended controls (when live — DRAFT)

| Topic | Draft position |
|-------|----------------|
| **Definition** | Per UK MLR / counsel guidance (domestic and foreign PEPs; family members; known close associates) |
| **Identification** | Screening at onboarding + periodic refresh |
| **Treatment** | PEPs are not automatically banned; they require **EDD** and senior approval where required |
| **Source of wealth / funds** | Obtain and document where risk requires |
| **Monitoring** | Enhanced ongoing monitoring |

All PEP definitions and approval thresholds are **subject to counsel confirmation**.

---

## 9. Transaction monitoring (concepts)

### 9.1 Current status

**No customer transactions** occur. Sepolia testnet activity is **not** customer value transfer.

### 9.2 Intended concepts (when live — DRAFT)

If Goldbit (or partners) process customer value movements, monitoring should include:

| Concept | Draft intent |
|---------|--------------|
| **Expected activity profile** | Built at onboarding from declared purpose and risk rating |
| **Anomaly detection** | Unusual size, frequency, velocity, or counterparties vs profile |
| **Rules examples** | Rapid in/out; structuring; sanctions-hit counterparties; sudden jurisdiction change |
| **Crypto-specific (if applicable)** | Interaction with high-risk services (mixers, sanctioned addresses) — tooling TBD |
| **Alert handling** | Alerts reviewed by trained staff; documented disposition |
| **Partner model** | If custody/execution sits with a regulated partner, clarify **who** monitors what in writing |

**Draft principle:** Monitoring design must match the **actual** product (non-custodial token trading on third-party venues vs any future partner-held balances). Counsel and product design must align before go-live.

---

## 10. Suspicious activity escalation

### 10.1 Current phase

Anyone at Goldbit who suspects that an inbound request seeks to misuse the company for ML/TF should:

1. **Not** proceed with any informal “deal”  
2. Preserve communications  
3. Seek **immediate counsel advice** on whether/how to report  
4. **Not tip off** the suspected party  

### 10.2 Intended internal escalation (when live — DRAFT)

| Step | Action |
|------|--------|
| 1 | Staff identify unusual behaviour or suspicion |
| 2 | Submit **internal suspicious activity report** to MLRO without delay |
| 3 | **Do not tip off** the customer |
| 4 | MLRO assesses and records decision |
| 5 | Where required, MLRO submits external report to the appropriate UK authority (e.g. NCA) per then-current law |
| 6 | Follow consent / defence procedures as advised by counsel |
| 7 | Restrict or exit relationship as required |

### 10.3 Tipping off

Staff must not disclose that a SAR has been made or that an investigation is underway, except as permitted by law. Training on tipping-off will be part of the pre-go-live programme.

---

## 11. Record retention

### 11.1 Current status

No customer CDD files exist.

### 11.2 Intended retention (when live — DRAFT)

| Record type | Draft retention concept |
|-------------|-------------------------|
| CDD / KYC documents and verification results | Retain for the period required by UK law after end of relationship (counsel to confirm — often **5 years** under MLR; verify current rule) |
| Transaction records | Same — counsel to confirm |
| SARs and MLRO decisions | Retain securely per legal requirements |
| Training records | Retain per policy |
| Sanctions / PEP screening logs | Retain with CDD file |

### 11.3 Security and access

KYC data is highly sensitive. Intended controls:

- Access on need-to-know basis  
- Encryption in transit and at rest where feasible  
- Vendor DPAs where third parties process personal data  
- Alignment with UK GDPR / Data Protection Act — **privacy policy to be counsel-reviewed**

---

## 12. Training (future)

Before go-live, Goldbit intends to require AML awareness training for all relevant persons covering:

- CDD / EDD basics  
- Sanctions and PEPs  
- Red flags  
- Internal SAR process  
- Tipping off  
- Data protection basics  

Frequency: on induction and at least annually (draft).

---

## 13. Independent review and policy maintenance

| Activity | Draft intent |
|----------|--------------|
| Counsel review | **Required before adoption** |
| Annual review | Policy reviewed at least annually or after material product/legal change |
| Audit | Independent compliance review when scale warrants |
| Version control | Track versions; retire superseded drafts |

---

## 14. Relationship to other Goldbit documents

| Document | Relationship |
|----------|--------------|
| `docs/compliance/risk-framework.md` | Broader enterprise risks including regulatory |
| `docs/business/capital-plan/` | Budget assumptions for compliance build-out |
| PASS / regulatory packs | Business model honesty; **no customers today** |
| Execution & custody model | Clarifies that Goldbit does not hold customer funds today |

---

## 15. Adoption checklist (before any live customers)

- [ ] UK counsel review and rewrite of this draft  
- [ ] Confirm whether Goldbit is in scope for MLR / crypto obligations  
- [ ] Appoint MLRO / Nominated Officer (if required)  
- [ ] Select KYC / sanctions screening vendor(s)  
- [ ] Write detailed CDD playbooks and rejection procedures  
- [ ] Define SAR templates and escalation contacts  
- [ ] Implement secure record storage and retention schedule  
- [ ] Staff training completed  
- [ ] Board / director approval of final policy  
- [ ] **No customer deposits until checklist complete**

---

## 16. Document control

| Version | Date | Author | Change |
|---------|------|--------|--------|
| 0.1 Draft | 11 July 2026 | Ali Niazi Ghadim | First professional draft for counsel review |

**Approval:** *Not approved — DRAFT ONLY*

---

## End of draft

**Reminder:** Goldbit Ltd currently has **no customers**, **no deposits**, and **no onboarding process**. This document must not be represented as an active compliance programme or as evidence of FCA authorisation.
