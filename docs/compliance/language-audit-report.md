# Goldbit Ltd — Language Audit Report

**Version:** 1.0 · **11 July 2026**  
**Scope:** Markdown (`.md`) files under `goldbit-platform` (excluding `node_modules`)  
**Method:** Pattern search for advice, approval, authorised product, guaranteed returns, and regulated-activity implication  
**Action taken:** Remediation applied 11 July 2026 — see `docs/compliance/language-remediation-log.md`

**Disclaimer:** This is an internal language-risk review, not legal advice. Counsel should confirm which phrases need change for public use.

---

## 1. Executive summary

| Finding | Count (approx.) |
|---------|-----------------|
| High-priority phrases (external-facing or speech scripts) | **12** |
| Medium (internal/FCA packs with future-tense product certainty) | **10** |
| Low (disclaimers that correctly negate risk, or meta-discussion of risk) | Many — **not listed as defects** |
| Explicit “guaranteed returns” as a **promise** | **0 found** (only negations / bans) |
| Explicit “FCA approved / we are authorised” as a **claim** | **0 found** (only negations / bans) |

**Overall:** The repo is generally careful with disclaimers. The main residual risk is **certainty language** that assumes FCA authorisation will be granted, that authorisation is the **only** remaining step, or that describes a **live UK investment / wealth product** in present or near-certain future tense — which can sound like an authorised product narrative or invite investment-advice / promotions scrutiny.

**Pete Chapman’s steer (context):** Goldbit may be able to **stay outside** the perimeter; language that presupposes a full authorisation path can fight that strategy.

---

## 2. Severity scale

| Severity | Meaning |
|----------|---------|
| **High** | External pitch / speech script / one-pager — change before next send |
| **Medium** | Formal packs sent to FCA/investors — clarify tense and conditionality |
| **Low** | Internal planning; still improve when next edited |

---

## 3. Findings

### F-01 — “FCA authorisation only” as sole remaining step

| Field | Content |
|-------|---------|
| **File** | `docs/investor/Networking-One-Pager.md` |
| **Quote** | `One step from live UK product: **FCA authorisation only**.` |
| **Also** | `**Live UK product:** awaits FCA authorisation only (step 10 of 10)` · `**9 of 10 steps complete** — FCA green light is step 10 only` |
| **Implies** | Authorised product is inevitable; only regulator stands in the way; underplays audit, counsel, partners, perimeter (may be **outside**) |
| **Risk** | Overstates readiness; may imply an authorised UK product path is locked in; financial promotions / misleading statements risk if used with retail |
| **Safer wording** | `Live UK consumer offering is not available. Next steps include counsel perimeter review, possible PASS, audit, and — only if in scope — authorisation. Testnet engineering is advanced; regulatory and commercial gates remain.` |

---

### F-02 — Same “authorisation only” narrative in readiness register

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md` |
| **Quote** | `only regulatory authorisation and post-authorisation operational activation remain before a live UK consumer wealth product` |
| **Also** | Title / framing: `9 of 10 Complete` · `live UK product awaits FCA green light only` |
| **Implies** | Wealth product is the destination; authorisation is a rubber stamp after “complete” work |
| **Risk** | “Wealth product” + “green light only” can read as marketing an authorised investment product; conflicts with “may stay outside perimeter” |
| **Safer wording** | `Engineering and documentation for a possible future UK offering are advanced. Live UK consumer activity requires counsel confirmation of perimeter, and — if in scope — authorisation plus partners. No wealth product is live.` |

---

### F-03 — Pitch script: “will operate under FCA authorisation once granted”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` |
| **Quote** | `That is coded in our redemption contracts and will operate under FCA authorisation once granted.` |
| **Implies** | Authorisation will be granted; product will run as authorised firm activity |
| **Risk** | Presumes FCA outcome; sounds like a regulated-activity commitment to listeners |
| **Safer wording** | `Redemption contracts are designed for a future client product. Any UK live operation would follow counsel advice and, if required, the appropriate regulatory permissions — nothing is authorised or live today.` |

---

### F-04 — Pitch script: present-tense client app under authorisation

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` |
| **Quote** | `Clients use our app. They hold Goldbit Units in a segregated client pool. When they withdraw, twenty-five percent is instant from our cash buffer; the rest settles same day to their bank. It’s built in our redemption contracts — audited before UK launch under FCA authorisation.` |
| **Implies** | Present-tense live clients; authorised launch path certain; audit already tied to authorised launch |
| **Risk** | High — can be heard as describing an authorised product / safeguarding activity that does not exist |
| **Safer wording** | `In the designed future model, clients would use an app and hold Goldbit Units in a segregated pool with a regulated partner. Instant buffer and same-day settlement are design targets in our test contracts. No clients, no safeguarding partner, and no FCA authorisation today.` |

---

### F-05 — Liquidity architecture speech: “operated under FCA authorisation”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md` |
| **Quote** | `It’s coded in \`RedemptionManagerV1\`, audited before launch, and operated under FCA authorisation.` |
| **Implies** | Present/future certain authorised operation |
| **Risk** | Same as F-03/F-04; “audited before launch” may also overstate if audit not done |
| **Safer wording** | `Coded in RedemptionManagerV1 for a future model. External audit is planned before any mainnet/client launch. Operation would only follow the regulatory path counsel confirms — not live today.` |

---

### F-06 — Cash-out briefing long script: “operated under FCA authorisation once granted”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_CASH_OUT_EXIT_BRIEFING.md` |
| **Quote** | `coded in our redemption contracts and operated under FCA authorisation once granted` |
| **Implies** | Grant of authorisation assumed |
| **Risk** | Promotional certainty; regulated-activity narrative |
| **Safer wording** | `coded in our redemption contracts for a possible future client product, subject to counsel, partners, and any required permissions — not granted and not live today` |

---

### F-07 — “crypto investment product” (PASS supplemental)

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md` |
| **Quote** | `interested in a **rules-based** crypto investment product accessed via our platform` |
| **Implies** | Product is an investment product (FSMA / promotions sensitive category language) |
| **Risk** | Labels the offering as investment; may pull toward advice/promotions/perimeter analysis |
| **Safer wording** | `interested in a rules-based cryptoasset protocol / research prototype accessed via our information site and, if ever launched lawfully, a future application — subject to counsel`  
| **Note** | Keep “if authorised” framing if you retain gateway language: `if counsel confirms we offer a UK product at all` |

---

### F-08 — “rules-based investment system” / “automatic investment rules”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md` |
| **Quote** | `building a **rules-based investment system** on Ethereum` |
| **File** | `docs/regulatory/GOLDBIT_ARCHITECTURAL_SUMMARY_1PAGE.md` |
| **Quote** | `building **automatic investment rules** in computer code on Ethereum` |
| **Implies** | Investment management / advice-adjacent service |
| **Risk** | Investment advice / managing investments / arranging narratives |
| **Safer wording** | `building a rules-based risk and allocation **protocol** (signals and planning logic) on Ethereum testnet` · `automatic **risk rules** expressed in computer code` |

---

### F-09 — “UK consumer wealth product”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md` |
| **Quote** | `before a live UK consumer wealth product` |
| **Also** | `docs/regulatory/Goldbit_10_10_Blueprint.md` — `No UK consumer wealth product is live today` (negation — lower risk but still frames goal as wealth product) |
| **Implies** | Wealth management / consumer investment product positioning |
| **Risk** | Category language used by regulated wealth firms; promotions sensitivity |
| **Safer wording** | `before any live UK consumer-facing cryptoasset service (if counsel confirms a launch path)` · when negating: `No UK consumer-facing service is live today` |

---

### F-10 — “facilitate user access” / “connect users to execution or custody partners”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md` |
| **Quote** | `if we facilitate user access to crypto exposure` · `if we connect users to execution or custody partners` |
| **Implies** | Possible **dealing** / **arranging** regulated activities (document correctly flags for counsel — but phrasing can be read as intended business) |
| **Risk** | Arranger / dealing perimeter (Pete’s top risk) if treated as product intent without mitigations |
| **Safer wording** | `Counsel will assess whether any future design that introduces partner routing would constitute arranging or dealing; current model does not connect UK retail users to execution or custody partners.` |

---

### F-11 — Platform engineering: “FCA authorisation is step 10 only”

| Field | Content |
|-------|---------|
| **File** | `docs/investor/Platform-Engineering-Status.md` |
| **Quote** | `**9 of 10 launch steps complete** — FCA authorisation is step 10 only` |
| **Implies** | Same certainty as F-01/F-02 |
| **Risk** | Investor overconfidence; underplays legal/audit |
| **Safer wording** | `Engineering checklist items for testnet readiness are largely complete; regulatory perimeter, audit, and any authorisation (if required) remain open.` |

---

### F-12 — Investor conversation guide: outdated “FCA sandbox”

| Field | Content |
|-------|---------|
| **File** | `GOLDBIT_INVESTOR_CONVERSATION_GUIDE.md` |
| **Quote** | `regulatory preparation including FCA sandbox work` |
| **Implies** | Sandbox participation / pathway |
| **Risk** | Factually stale (Innovation Pathways/Sandbox closed for new crypto); can sound like regulatory endorsement track |
| **Safer wording** | `regulatory preparation including FCA PASS engagement and counsel-led perimeter analysis (Innovation Pathways/Sandbox not available for new crypto applications)` |

---

### F-13 — What-Needs-Doing: “Step 10 = FCA authorisation + activation”

| Field | Content |
|-------|---------|
| **File** | `docs/investor/What-Needs-Doing-Next.md` |
| **Quote** | `Status: 9 of 10 complete · Step 10 = FCA authorisation + activation` |
| **Implies** | Authorisation is the planned finish line |
| **Risk** | Medium — internal/investor doc; same narrative risk as F-01 |
| **Safer wording** | `Engineering/docs largely complete. Remaining: funding, counsel perimeter decision, then either stay outside or pursue authorisation + activation if in scope.` |

---

### F-14 — EXECUTION model: “safest, smartest choice”

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md` |
| **Quote** | `why it is the safest, smartest choice for where Goldbit is today` |
| **Implies** | Superlative safety claim |
| **Risk** | Low–medium marketing puff; not advice per se but avoid in consumer copy |
| **Safer wording** | `why it is the preferred design choice for Goldbit’s current stage` |

---

### F-15 — Raise terms in public one-pager (£2.5M for 5%)

| Field | Content |
|-------|---------|
| **File** | `docs/investor/Networking-One-Pager.md` |
| **Quote** | `Raising **£2.5M for 5% company equity**` |
| **Implies** | Concrete securities offer terms |
| **Risk** | Financial promotion of company securities if widely circulated without exemptions/approvals — **equity** not GBIT, but still sensitive |
| **Safer wording** | `Exploring a private company equity raise to fund audit and legal work — terms TBD / available under NDA`  
| **Note** | Not “investment advice,” but promotions-adjacent |

---

## 4. Patterns that are **OK** (not counted as defects)

These appear often and are **protective**, not problematic:

- `Not FCA-authorised` / `Not FCA approval` / `no FCA authorisation today`
- `no guaranteed returns`
- `Not legal advice` / `Not an investment offer`
- Risk-framework discussion of arranging/advice as **risks to avoid**
- PASS pack lists of permissions **for counsel discussion** (keep conditional)

Do **not** remove honest negations when editing risky phrases.

---

## 5. Priority edit queue (manual — not done in this pass)

| Priority | Files |
|----------|-------|
| **P0** | `docs/investor/Networking-One-Pager.md` |
| **P0** | `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` (speech scripts) |
| **P0** | `docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md` (speech block) |
| **P0** | `docs/regulatory/FCA_CASH_OUT_EXIT_BRIEFING.md` (speech block) |
| **P1** | `docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md` |
| **P1** | `docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md` (“investment system/product”) |
| **P1** | `docs/regulatory/GOLDBIT_ARCHITECTURAL_SUMMARY_1PAGE.md` |
| **P1** | `docs/investor/Platform-Engineering-Status.md` · `What-Needs-Doing-Next.md` |
| **P2** | `GOLDBIT_INVESTOR_CONVERSATION_GUIDE.md` (sandbox wording) |
| **P2** | `docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md` (superlatives) |

Also sync any **PDF exports** in `Goldbit-Documents` after markdown fixes (PDFs were not exhaustively scanned in this pass).

---

## 6. Suggested house style (for future writing)

| Avoid | Prefer |
|-------|--------|
| FCA authorisation only / green light only | counsel perimeter + optional authorisation if in scope |
| once granted / will operate under FCA authorisation | if required and obtained / subject to counsel |
| Clients use our app (present) | In the designed future model… |
| investment system / wealth product / investment product | protocol / rules-based risk framework / possible future UK service |
| facilitate / connect users to partners | do not arrange; partners only under counsel-approved design |
| 9/10 complete (external) | testnet engineering advanced; regulatory path open |

---

## 7. Scan limitations

- **Markdown only** in this repo; landing-page TSX/JSX and PDFs outside `goldbit-platform` need a separate pass.  
- `node_modules` excluded.  
- Negated phrases (`no guaranteed returns`) were not treated as violations.  
- No automatic rewrites performed.

---

## 8. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial language audit report (findings only) |
