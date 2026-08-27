# Goldbit Ltd — Language Remediation Log

**Version:** 1.0 · **11 July 2026**  
**Source:** `docs/compliance/language-audit-report.md` (P0 + P1; plus related investor/landing scan items)  
**Scope of edits:** `goldbit-platform` markdown; `Goldbit-Landing-Page/src/constants/regulatoryPosture.ts`  
**Not edited this pass:** PDF exports; `Goldbit-Documents/` mirrors (sync separately); archive folders; protective negations (`no guaranteed returns`, `not FCA-authorised`)

**Disclaimer:** Wording hygiene only. Not legal advice. Counsel should confirm public-facing text.

---

## Scan coverage

| Surface | Result |
|---------|--------|
| Markdown under `goldbit-platform/docs` + root investor guides | P0/P1 phrases remediated |
| Landing page `src/` | Softened FSMA pathway certainty; other hits were protective negations only |
| Investor materials / FAQ / conversation guide | Conversation guide sandbox wording fixed; FAQ “no guaranteed returns” left as protective |
| One-pagers / pitch / speech scripts | Networking one-pager + Part-07 / liquidity / cash-out briefing scripts fixed |
| Technical accuracy | Sepolia status, test counts, contract names, CH number, fee BPS unchanged |

---

## Remediations

### R-01 · F-01 / F-15 — Networking one-pager

| Field | Content |
|-------|---------|
| **File** | `docs/investor/Networking-One-Pager.md` |
| **Original** | `Raising **£2.5M for 5% company equity** to fund audit, counsel, and FCA gateway prep — **not a token sale**. One step from live UK product: **FCA authorisation only**.` |
| **Replacement** | `Exploring a private company equity raise to fund audit and legal work — **not a token sale**. Live UK consumer offering is **not available**. Next steps include counsel perimeter review, audit, and — only if in scope — any required regulatory permissions.` |
| **Original** | `**9 of 10 steps complete** — FCA green light is step 10 only` |
| **Replacement** | `Testnet engineering and docs advanced — regulatory perimeter, audit, and commercial gates remain` |
| **Original** | `**Live UK product:** awaits FCA authorisation only (step 10 of 10)` |
| **Replacement** | `**Live UK consumer offering:** not available — counsel perimeter review and other gates remain` |

---

### R-02 · F-03 / F-04 — Part-07 cash-out letter scripts

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md` |
| **Original** | `…will operate under FCA authorisation once granted… safeguarding and live GBP rails follow authorisation.` |
| **Replacement** | `…Any UK live operation would follow counsel advice and, if required, the appropriate regulatory permissions — nothing is authorised or live today… safeguarding and live GBP rails would follow only if a counsel-approved live path requires them.` |
| **Original** | `Clients use our app. They hold Goldbit Units… audited before UK launch under FCA authorisation.` |
| **Replacement** | `In the designed future model, clients would use an app… External audit is planned before any mainnet or client launch. … No clients, no safeguarding partner, and no FCA authorisation today.` |
| **Original** | `UK consumer launch \| **Post FCA authorisation only**` |
| **Replacement** | `UK consumer launch \| **Only after counsel confirms path and any required permissions**` |

---

### R-03 · F-05 — Liquidity architecture speech + framing

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md` |
| **Original** | `UK consumer launch follows FCA authorisation…` / `**Client promise (authorised UK product):**` |
| **Replacement** | `Any UK consumer launch would follow counsel perimeter confirmation…` / `**Designed future client model (not live; not authorised):**` |
| **Original** | `It’s coded in \`RedemptionManagerV1\`, audited before launch, and operated under FCA authorisation.` |
| **Replacement** | `Coded in RedemptionManagerV1 for a future model. External audit is planned… Operation would only follow the regulatory path counsel confirms — not live today.` |

---

### R-04 · F-06 — FCA cash-out exit briefing

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_CASH_OUT_EXIT_BRIEFING.md` |
| **Original** | `**Post FCA authorisation only**` (Phase 5) |
| **Replacement** | `**Only after counsel confirms path and any required permissions**` |
| **Original** | `…operated under FCA authorisation once granted… Client safeguarding and live GBP rails follow authorisation.` |
| **Replacement** | `…subject to counsel, partners, and any required permissions — not granted and not live today… would follow only if a counsel-approved live path requires them.` |

---

### R-05 · F-02 / F-09 — Launch readiness register

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md` |
| **Original** | Title/framing: `FCA Launch Readiness (9 of 10 Complete)` · `only regulatory authorisation… remain before a live UK consumer wealth product` · `live UK product awaits FCA green light only` |
| **Replacement** | Title: `Launch Readiness Register (Engineering Advanced; Regulatory Path Open)` · counsel perimeter + authorisation **if in scope** · `live UK consumer offering is not available` · Step 10 reframed as open live path, not rubber-stamp authorisation |
| **Original** | `**No UK consumer wealth product** live today` |
| **Replacement** | `**No UK consumer-facing service** live today` |

---

### R-06 · F-07 / F-08 / F-10 — PASS supplemental

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md` |
| **Original** | `building a **rules-based investment system** on Ethereum` |
| **Replacement** | `building a rules-based risk and allocation **protocol** (signals and planning logic) on Ethereum testnet` |
| **Original** | `if we facilitate user access to crypto exposure` / `if we connect users to execution or custody partners` |
| **Replacement** | Counsel-assessment framing; **current model does not** connect UK retail users to execution or custody partners |
| **Original** | `**Primary market (if authorised):** … **rules-based** crypto investment product accessed via our platform` |
| **Replacement** | `**Primary market (if counsel confirms a UK offering at all):** … rules-based cryptoasset protocol / research prototype… subject to counsel` |

---

### R-07 · F-08 — Architectural summary one-pager

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/GOLDBIT_ARCHITECTURAL_SUMMARY_1PAGE.md` |
| **Original** | `building **automatic investment rules** in computer code on Ethereum` |
| **Replacement** | `building automatic **risk rules** expressed in computer code on Ethereum` |

---

### R-08 · F-11 — Platform engineering status

| Field | Content |
|-------|---------|
| **File** | `docs/investor/Platform-Engineering-Status.md` |
| **Original** | `**9 of 10 launch steps complete** — FCA authorisation is step 10 only` |
| **Replacement** | `Engineering checklist items for testnet readiness are largely complete; regulatory perimeter, audit, and any authorisation (if required) remain open.` |
| **Original** | `FCA launch readiness (9/10) … step 10 = authorisation only` / checklist `9/10 … authorisation only` |
| **Replacement** | Docs advanced; perimeter/audit/authorisation if required remain open |

---

### R-09 · F-13 — What needs doing next

| Field | Content |
|-------|---------|
| **File** | `docs/investor/What-Needs-Doing-Next.md` |
| **Original** | `Status: 9 of 10 complete · Step 10 = FCA authorisation + activation` |
| **Replacement** | `Engineering/docs largely complete. Remaining: funding, counsel perimeter decision, then either stay outside or pursue authorisation + activation if in scope.` |

---

### R-10 · Related (investor / Three Doors / Blueprint)

| Field | Content |
|-------|---------|
| **File** | `docs/regulatory/THREE_DOORS_EXIT_AT_A_GLANCE.md` |
| **Original** | `**Post FCA authorisation**` / `**Authorisation + safeguarding**` |
| **Replacement** | `**Only after counsel confirms path**` / `**Counsel: permissions + safeguarding if in scope**` |
| **File** | `docs/regulatory/Goldbit_10_10_Blueprint.md` |
| **Original** | `No UK consumer wealth product is live today` (and related status/footer) |
| **Replacement** | `No UK consumer-facing service is live today` |
| **File** | `docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md` |
| **Original** | `why it is the safest, smartest choice for where Goldbit is today` |
| **Replacement** | `why it is the preferred design choice for Goldbit’s current stage` |
| **File** | `GOLDBIT_INVESTOR_CONVERSATION_GUIDE.md` |
| **Original** | `regulatory preparation including FCA sandbox work` |
| **Replacement** | `regulatory preparation including FCA PASS engagement and counsel-led perimeter analysis (Innovation Pathways/Sandbox not available for new crypto applications)` |

---

### R-11 · Landing page

| Field | Content |
|-------|---------|
| **File** | `../Goldbit-Landing-Page/src/constants/regulatoryPosture.ts` |
| **Original** | `we are preparing for the FSMA authorisation pathway with counsel` |
| **Replacement** | `any future UK live path depends on counsel perimeter review and — only if in scope — the appropriate permissions` |
| **Note** | Other landing/FAQ hits were protective negations of guaranteed returns / authorisation — **left unchanged** |

---

## Intentionally unchanged

| Item | Reason |
|------|--------|
| Honest negations (`not FCA-authorised`, `no guaranteed returns`) | Protective; audit §4 |
| Risk-framework discussion of arranging/advice as risks | Meta-risk language, not product claims |
| `FCA_SANDBOX_APPLICATION_PACKAGE.md` filename / historic package title | Technical archive package; not present-tense “we are in sandbox” claim in remediated pitch surfaces |
| Gap analysis / language-audit report quotes | Historical findings documents |
| PDFs under `Goldbit-Documents/pdf/` | Stale until regenerated from updated markdown |
| `Goldbit-Documents/` markdown mirrors | Not auto-synced this pass — copy from platform canon when packaging |

---

## Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | P0/P1 remediation applied; log created |
