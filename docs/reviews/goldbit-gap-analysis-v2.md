# Goldbit Ltd — Gap Analysis v2

**Multi-lens review:** FCA regulatory consultant · UK startup investor · Smart-contract auditor  
**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 2.0 · **11 July 2026**  
**Baseline:** Protocol architecture treated as **complete** on **Sepolia**; focus = regulatory, operational, governance, security, commercial readiness  

**Not in scope of this review:** Rebuilding contracts, changing mandate rules, or inventing legal conclusions (in/out of perimeter, token classification, permissions required).

**Disclaimer:** Internal readiness assessment. Not legal advice. Not an investment recommendation. Not FCA approval. Effort estimates are founder-planning placeholders.

---

## 1. Cross-lens verdict

| Lens | One-line verdict |
|------|------------------|
| **FCA consultant** | Strong honesty and PASS paperwork; **do not meet FCA unprepared**; language still assumes authorisation path; perimeter undecided |
| **UK investor** | Impressive testnet build for stage; **not investable as “9/10 live”**; missing CH/IP pack, counsel memo, audit, clean raise terms |
| **Smart-contract auditor** | Codebase appears audit-ready (tests, manifests, threat model package); **not audit-complete**; key/ops maturity lag mainnet |

**Do not rebuild the protocol.** Close **cash-gated** and **governance/security ops** gaps.

---

## 2. What is already strong (not gaps)

| Area | Evidence |
|------|----------|
| Sepolia V2 + blueprint stack | Deployed, validated (STEP 47/48), Etherscan verify narrative |
| Automated tests | ~312 passing |
| Non-custodial / signals-only design docs | Execution & custody model; One Page Truth |
| FCA PASS pack + supplemental | Submitted / prepared |
| Audit *package* (pre-engagement) | STEP 50/51 materials in data room |
| New readiness docs (Jul 2026) | Capital plan, risk, AML draft, privacy, security, mainnet checklist, data-room index, language audit |
| Counsel contact | Richardson Lissack quote held; PASS deferred pending clarity |

---

## 3. Critical gaps

### C1 — No external counsel perimeter / scoping memo

| Field | Content |
|-------|---------|
| **Why it matters** | FCA consultant: PASS without a clear “permissions needed / not needed” story risks scope creep. Investor: regulatory path is the #1 UK fintech risk. Auditor: irrelevant to bytecode, but blocks responsible mainnet. Counsel has indicated possible **outside-perimeter** path — undecided without paid work. |
| **Recommended action** | When funded: instruct held scoping (~£6k+VAT indicative) or equivalent; until then keep PASS deferred and tighten language (see C3). |
| **Estimated effort** | 1–3 weeks calendar after payment · founder prep 2–4 days |
| **Dependencies** | Funding · counsel availability · clean one-pager + architecture pack |
| **Lenses** | FCA ★★★ · Investor ★★★ · Auditor ★ |

### C2 — No completed external smart-contract audit

| Field | Content |
|-------|---------|
| **Why it matters** | Auditor: cannot attest production safety without engagement. Investor: unaudited mainnet is often a hard no. FCA consultant: consumer-facing claims before audit amplify conduct risk. |
| **Recommended action** | Engage 1–2 firms from audit package; fund remediation buffer; no mainnet until Critical/High closed. |
| **Estimated effort** | 6–12 weeks · £40k–£100k+ ASSUMPTION (validate quotes) |
| **Dependencies** | Funding · frozen release commit · remediation engineering time |
| **Lenses** | Auditor ★★★ · Investor ★★★ · FCA ★★ |

### C3 — External messaging assumes “FCA authorisation only / 9 of 10”

| Field | Content |
|-------|---------|
| **Why it matters** | Language audit found high-risk certainty phrases on one-pager and speech scripts. Can mislead investors and sound like an authorised product narrative; fights “may stay outside perimeter.” |
| **Recommended action** | Manually apply P0 fixes from `docs/compliance/language-audit-report.md`; regenerate affected PDFs; retrain pitch script. |
| **Estimated effort** | 1–3 days |
| **Dependencies** | None (can start now) |
| **Lenses** | FCA ★★★ · Investor ★★★ · Auditor ★ |

### C4 — Runway / funding gap (no revenue; Alliance declined)

| Field | Content |
|-------|---------|
| **Why it matters** | Investor: cannot pay counsel/audit without capital. FCA consultant: unfunded compliance plans are paper. Auditor: engagement won’t start. |
| **Recommended action** | Execute capital-plan scenarios; private equity raise only; no unaffordable debt; keep Pete quote warm. |
| **Estimated effort** | Ongoing · weeks–months fundraising |
| **Dependencies** | Clean teaser + NDA data room · realistic ask (not overstated 9/10) |
| **Lenses** | Investor ★★★ · FCA ★★ · Auditor ★★ |

### C5 — Corporate hygiene pack missing (CH filings, cap table, IP assignment)

| Field | Content |
|-------|---------|
| **Why it matters** | Investor DD blocker. FCA consultant: firm identity/control clarity. Auditor: who owns the IP being audited. |
| **Recommended action** | Assemble Companies House extract, articles, cap table, founder→Ltd IP assignment (counsel). |
| **Estimated effort** | 3–10 days (+ counsel for IP deed) |
| **Dependencies** | Accountant/counsel for some items · funding for deed drafting |
| **Lenses** | Investor ★★★ · FCA ★★ · Auditor ★★ |

---

## 4. High priority gaps

### H1 — PASS timing vs readiness (risk of early meeting)

| Field | Content |
|-------|---------|
| **Why it matters** | Counsel advised not to attend PASS until regulatory position clearer. Early meeting can fix a broad perimeter story. |
| **Recommended action** | If FCA offers a slot, request later date; prepare capital/risk/AML/officer drafts meanwhile. |
| **Estimated effort** | 0.5 day to draft deferral · ongoing prep 1–2 weeks |
| **Dependencies** | Counsel memo ideal but not required to *defer* |
| **Lenses** | FCA ★★★ · Investor ★★ |

### H2 — Phase 1 single-EOA key concentration (pre-mainnet)

| Field | Content |
|-------|---------|
| **Why it matters** | Auditor: deployer/owner key is systemic risk. Investor: key-person + hack narrative. FCA consultant: operational resilience concern if live. |
| **Recommended action** | Hardware wallets now; Sepolia ownership-migration dry-run; multisig targets before mainnet value (`docs/governance/`, `docs/security/`). |
| **Estimated effort** | 1–3 weeks ops |
| **Dependencies** | Hardware devices · signer plan · runbooks |
| **Lenses** | Auditor ★★★ · Investor ★★★ · FCA ★★ |

### H3 — No production monitoring / keeper SRE

| Field | Content |
|-------|---------|
| **Why it matters** | Auditor/ops: silent failure on mainnet. Investor: “who watches this?” FCA: consumer harm if live signals drive real flows later. |
| **Recommended action** | Budget RPC/alerts in capital plan; implement before go-live (not needed for Sepolia demo honesty). |
| **Estimated effort** | 1–3 weeks build · ongoing opex |
| **Dependencies** | Funding · mainnet decision |
| **Lenses** | Auditor ★★★ · Investor ★★ · FCA ★★ |

### H4 — Security policies written but unproven (no drills / inventory TBD)

| Field | Content |
|-------|---------|
| **Why it matters** | Docs ≠ controls. MFA inventory and backup drills still open on mainnet checklist. |
| **Recommended action** | Fill access inventory; enable MFA everywhere; run SEV-1 tabletop; sealed key-person pack. |
| **Estimated effort** | 2–5 days |
| **Dependencies** | None |
| **Lenses** | Auditor ★★★ · Investor ★★ · FCA ★★ |

### H5 — Data room “Missing” P0 items for serious raise

| Field | Content |
|-------|---------|
| **Why it matters** | Investor process stalls without NDA pack completeness (see data-room index). |
| **Recommended action** | Close P0 list in `docs/investors/data-room-index.md`; add founder CV; “no litigation” letter. |
| **Estimated effort** | 1–2 weeks |
| **Dependencies** | C5 · C1 partially |
| **Lenses** | Investor ★★★ |

### H6 — Ambiguous commercial path (authorisation vs outside-perimeter)

| Field | Content |
|-------|---------|
| **Why it matters** | Investor thesis unclear: regulated UK app vs lean protocol/software. Affects raise size and use of proceeds. |
| **Recommended action** | After C1, pick Path A (outside) or Path B (in-scope) explicitly; update capital plan and pitch. |
| **Estimated effort** | 1 day decision workshop post-counsel |
| **Dependencies** | C1 |
| **Lenses** | Investor ★★★ · FCA ★★★ |

### H7 — Audit engagement not started (package only)

| Field | Content |
|-------|---------|
| **Why it matters** | Distinct from C2 completion: even the *start* is blocked by cash/process. |
| **Recommended action** | Send RFP/package to shortlisted firms when deposit available; track Zealynx/grant status honestly. |
| **Estimated effort** | 1 week outreach · then vendor timeline |
| **Dependencies** | C4 |
| **Lenses** | Auditor ★★★ · Investor ★★ |

---

## 5. Medium priority gaps

### M1 — AML/KYC and privacy programmes are drafts only

| Field | Content |
|-------|---------|
| **Why it matters** | Fine while **no customers**; blockers before any live onboarding. Investor may ask to see drafts (OK if labelled). |
| **Recommended action** | Keep as draft; counsel rewrite before go-live; do not claim operational compliance. |
| **Estimated effort** | Counsel 1–3 weeks when needed |
| **Dependencies** | Product go-live decision · C1 |
| **Lenses** | FCA ★★ · Investor ★ |

### M2 — No signed custody / EMI / payment partners

| Field | Content |
|-------|---------|
| **Why it matters** | Only if Path B (in-scope client product). Route B design exists; no contracts. |
| **Recommended action** | Shortlist after counsel; do not pitch partners as live. |
| **Estimated effort** | 1–3 months BD post-funding |
| **Dependencies** | H6 Path B · funding |
| **Lenses** | FCA ★★ · Investor ★★ |

### M3 — Founder vesting / board not formalised

| Field | Content |
|-------|---------|
| **Why it matters** | Investor expectation at priced round; optional pre-raise. |
| **Recommended action** | Use templates in `docs/governance/`; execute with counsel at raise. |
| **Estimated effort** | 1–2 weeks legal |
| **Dependencies** | Raise process |
| **Lenses** | Investor ★★ |

### M4 — Incident / DR drills not evidenced

| Field | Content |
|-------|---------|
| **Why it matters** | Policies exist; auditors/investors want proof of practice. |
| **Recommended action** | Semi-annual tabletops; log results. |
| **Estimated effort** | 0.5 day each |
| **Dependencies** | H4 |
| **Lenses** | Auditor ★★ · Investor ★ |

### M5 — PDF / multi-repo language drift

| Field | Content |
|-------|---------|
| **Why it matters** | Goldbit-Documents PDFs and landing page may still carry P0 phrases after md fixes. |
| **Recommended action** | After language edits, regenerate PDFs; scan landing TSX separately. |
| **Estimated effort** | 1–2 days |
| **Dependencies** | C3 |
| **Lenses** | FCA ★★ · Investor ★★ |

### M6 — No formal SBOM / dependency attestation for auditors

| Field | Content |
|-------|---------|
| **Why it matters** | Auditor supply-chain hygiene; investor technical DD checkbox. |
| **Recommended action** | Generate lockfile/SBOM snapshot at audit kickoff. |
| **Estimated effort** | 0.5–1 day |
| **Dependencies** | Audit start |
| **Lenses** | Auditor ★★ |

### M7 — Officer list / AML structure / capital plan still “draft for PASS”

| Field | Content |
|-------|---------|
| **Why it matters** | Counsel listed these before a strong PASS. |
| **Recommended action** | Flesh drafts in capital-plan + risk + AML; mark assumptions. |
| **Estimated effort** | 2–4 days |
| **Dependencies** | None to draft |
| **Lenses** | FCA ★★ · Investor ★ |

---

## 6. Low priority gaps

### L1 — Bug bounty / external pentest

| Field | Content |
|-------|---------|
| **Why it matters** | Nice-to-have post-audit; not Sepolia-critical. |
| **Recommended action** | Consider after mainnet or funded growth. |
| **Estimated effort** | Weeks · variable cost |
| **Dependencies** | Audit · mainnet |
| **Lenses** | Auditor ★ · Investor ★ |

### L2 — Competitive landscape memo

| Field | Content |
|-------|---------|
| **Why it matters** | Standard investor appendix; not a blocker for angels who buy the founder. |
| **Recommended action** | 2-page memo when raising actively. |
| **Estimated effort** | 1 day |
| **Dependencies** | None |
| **Lenses** | Investor ★ |

### L3 — Second director / advisory board

| Field | Content |
|-------|---------|
| **Why it matters** | Key-person mitigation; optional. |
| **Recommended action** | See board-structure options; recruit when useful. |
| **Estimated effort** | Ongoing BD |
| **Dependencies** | Network · possibly equity |
| **Lenses** | Investor ★ · FCA ★ |

### L4 — Accelerator outcomes / Outlier wait

| Field | Content |
|-------|---------|
| **Why it matters** | Commercial optionality only; Alliance already declined. |
| **Recommended action** | Do not block critical path on accelerators. |
| **Estimated effort** | Passive0 |
| **Dependencies** | None |
| **Lenses** | Investor ★ |

### L5 — Public privacy notice URL

| Field | Content |
|-------|---------|
| **Why it matters** | If any personal data collected in practice; assumed none in drafts. |
| **Recommended action** | Verify waitlist/analytics; publish notice if needed. |
| **Estimated effort** | 0.5–2 days |
| **Dependencies** | Counsel · actual processing |
| **Lenses** | FCA ★ · Investor ★ |

---

## 7. Gap matrix (summary)

| ID | Severity | Theme | Start now? | Needs cash? |
|----|----------|-------|------------|-------------|
| C1 | Critical | Legal perimeter memo | Prep only | **Yes** |
| C2 | Critical | External audit complete | Prep package | **Yes** |
| C3 | Critical | Language / promotions posture | **Yes** | No |
| C4 | Critical | Funding / runway | **Yes** | N/A (is the cash) |
| C5 | Critical | CH / cap table / IP | **Yes** (partial) | Partial |
| H1 | High | PASS deferral discipline | **Yes** | No |
| H2 | High | Keys / multisig path | **Yes** | Low |
| H3 | High | Monitoring | Later | **Yes** |
| H4 | High | Security drills / MFA inventory | **Yes** | No |
| H5 | High | Data room P0 | **Yes** | Partial |
| H6 | High | Path A vs B commercial | After C1 | Soft |
| H7 | High | Audit engagement start | When funded | **Yes** |
| M1–M7 | Medium | Compliance drafts, partners, vesting, PDFs, SBOM, PASS packs | Mixed | Mixed |
| L1–L5 | Low | Bounty, competition, board, accelerators, privacy URL | Optional | Mixed |

---

## 8. Recommended 90-day sequence (no protocol rebuild)

```text
Days 1–14
  C3 language P0 fixes + PDF sync
  H1 PASS deferral ready
  H4 MFA inventory + backup/seed check
  C5 start CH/cap table/IP checklist
  H5 founder CV + data-room P0

Days 15–45
  C4 fundraising with honest narrative
  H2 hardware wallet procurement / custody dry-run plan
  M7 PASS prep drafts (capital/risk/AML/officers)

Days 45–90 (if funded)
  C1 counsel scoping
  H6 Path A/B decision
  H7 → C2 audit kickoff
  Defer mainnet until mainnet-readiness checklist PASS
```

---

## 9. Explicit non-recommendations

| Do not | Why |
|--------|-----|
| Rebuild protocol / change 7% rules for “gaps” | Architecture treated complete; gaps are ops/reg/commercial |
| Attend PASS to “get free legal answers” | Counsel advised against; FCA won’t replace counsel |
| Claim outside or inside perimeter without memo | No invented legal conclusions |
| Mainnet deploy to impress investors | Auditor and FCA lenses both fail |
| Credit-card £6k–£7k legal if unaffordable | Commercial survival > optics |

---

## 10. Related artefacts

| Doc | Path |
|-----|------|
| Language audit | `docs/compliance/language-audit-report.md` |
| Data room index | `docs/investors/data-room-index.md` |
| Mainnet checklist | `docs/mainnet/mainnet-readiness-checklist.md` |
| Capital plan | `docs/business/capital-plan/` |
| Risk framework | `docs/compliance/risk-framework.md` |
| A–Z status | Goldbit-Documents `A-Z-Done-vs-Needs-Doing` |

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 2.0 | 11 July 2026 | Multi-lens gap analysis (reg / investor / auditor); no protocol rebuild |

**Authors of lenses (simulated):** internal review styled as FCA consultant, UK startup investor, and smart-contract auditor perspectives — **not** formal opinions from those professionals.
