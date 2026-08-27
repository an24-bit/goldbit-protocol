# Goldbit Ltd — Repository Readiness Report

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Scope:** Entire `goldbit-platform` repository + linked diligence posture (docs, contracts, deployments, scripts)  
**Method:** Cross-check against data-room index, mainnet checklist, gap analysis v2, engineering status, fundraising/corporate packs  

**Baseline facts (do not soft-pedal)**

| Fact | Status |
|------|--------|
| Network | **Sepolia only** — mainnet **not** deployed |
| Customers | **None** |
| Revenue | **£0** |
| FCA authorisation | **Not held** · not claimed |
| Legal perimeter | **Undecided** (counsel not instructed) |
| Team | Solo founder |
| Protocol architecture (current V2 / blueprint design) | Largely **complete** on Sepolia |

**Disclaimer:** Internal readiness assessment. Not legal advice. Not an investment recommendation. Not FCA approval. Scores are **conservative** by design — documentation ≠ operational or regulatory readiness.

**Related:** `goldbit-gap-analysis-v2.md` · `docs/mainnet/mainnet-readiness-checklist.md` · `docs/investors/data-room-index.md` · `docs/investors/data-room-gap-closure-plan.md`

---

## 1. Executive verdict

Goldbit is a **strong Sepolia prototype** with substantial documentation and investor/FCA paperwork. It is **not** a live product, **not** audit-complete, **not** counsel-cleared, and **not** mainnet-ready.

| Question | Answer |
|----------|--------|
| Rebuild the protocol? | **No** — not the bottleneck |
| Deploy mainnet now? | **No** |
| UK consumer go-live now? | **No** |
| Ready for Tier-0 teaser? | **Mostly** (with honesty banner) |
| Ready for Tier-2 deep DD? | **No** — P0 corporate/legal gaps remain |
| Ready to instruct counsel/audit? | **Yes, when funded** — packages exist |

---

## 2. Readiness scores (conservative)

Scale: **0 = nothing meaningful** · **100 = production-ready for that domain**.  
Scores penalise missing external proof (audit, counsel, drills), not just missing markdown.

| Domain | Score | One-line reason |
|--------|------:|-----------------|
| **Product** | **28%** | Public story and site exist; no customers, no live app, landing not wired to chain, charts illustrative |
| **Technology** | **70%** | Sepolia V2 + blueprint validated, large test suite, scripts/manifests; unaudited, some modules undeployed, no mainnet |
| **Security** | **22%** | Policy suite written; no external audit/pentest/secrets-scan evidence, drills incomplete, key inventory TBD |
| **Governance** | **38%** | Phase 1 founder model documented honestly; Safes not active owners; corporate hygiene incomplete |
| **Compliance** | **28%** | PASS packs + drafts + language remediation; no counsel opinion; programmes not in force |
| **Fundraising** | **32%** | Teaser/capital/data-room drafts exist; CH/cap table/IP/NDA P0 gaps block serious DD |
| **Mainnet readiness** | **8%** | Checklist master verdict **NO — FAIL** on audit, legal, multisig ops, monitoring, keys |

### Score notes (anti-inflation)

- **Technology is not 90%+** because “architecture complete on Sepolia” ≠ audited production system.  
- **Security is not ~policy completeness**; unaudited + undrilled ≈ low twenties.  
- **Compliance is not high** because PASS paperwork without perimeter opinion is still early.  
- **Mainnet stays single digits** until blocking gates flip to PASS.

**Unweighted average of the seven scores ≈ 32%.** Treat as a rough “company readiness” sense-check only — mainnet and product correctly drag the mean down.

---

## 3. What is complete

| Item | Evidence |
|------|----------|
| UK limited company | CH **17298438** referenced across docs |
| Core V2 protocol on Sepolia | `deployments/sepolia-v2/`; Platform-Engineering-Status |
| Blueprint / Three Doors fee proof on Sepolia | FeeCollector, ClientPoolLedgerStub, VestingFactory addresses documented |
| Automated tests (claimed suite) | ~312 passing narrative; `npm test` |
| Sepolia validation scripts | `validate:protocol-sepolia-v2`, `validate:e2e-sepolia-v2`, `validate:blueprint-sepolia`, etc. |
| Etherscan verification narrative | 14/14 contracts (docs) |
| Non-custodial / signals design documentation | Execution & custody model; One Page Truth (external pack) |
| Founder governance baseline | `docs/governance/founder-governance.md` |
| Phase 1 vs Phase 2 ownership **design** | `MULTISIG_STRUCTURE.md`, `OWNERSHIP_TARGETS.md` |
| Security / IR / backup / key-management **documents** | `docs/security/` |
| Risk framework + AML/privacy **drafts** | `docs/compliance/`, `docs/privacy/` |
| Capital plan + fundraising drafts | `docs/business/capital-plan/`, `docs/fundraising/` |
| Corporate **templates** | `docs/corporate/` |
| Investor data-room index + gap-closure plan | `docs/investors/` |
| Language audit + P0/P1 remediation (repo markdown) | `docs/compliance/language-*` |
| Mainnet readiness checklist (honest FAIL) | `docs/mainnet/mainnet-readiness-checklist.md` |
| Gap analysis v2 | `docs/reviews/goldbit-gap-analysis-v2.md` |
| FCA PASS / regulatory letter packs | `docs/regulatory/` (+ Goldbit-Documents mirrors) |

---

## 4. What is partially complete

| Item | What’s done | What’s missing |
|------|-------------|----------------|
| Public landing page | Live informational site | Not wired to Sepolia; Netlify redeploy/latest addresses pending (per engineering status) |
| Three Doors commercial model | Design locked; Sepolia stubs/proof | No live Door B consumers; Door A raise terms TBD |
| Client redemption stack | Coded + tested locally (`ClientShareLedgerV1`, `RedemptionManagerV1`) | Not deployed on Sepolia as live client product |
| GBIT custody structure | Provisioning docs / placeholders | Addresses not all finalized; transfers incomplete |
| Multisig infrastructure | Safe addresses / provision scripts may exist | **Not** operational protocol owners; `ownershipStatus` pending |
| AML / privacy programmes | Draft policies appropriate for no customers | Not in force; no live MLRO/sanctions vendor |
| Token classification | Facts brief | No counsel **opinion** |
| Investor data room | Strong tech Available set | ~68 Missing/Draft gaps (18 P0) |
| Language hygiene | Repo MD remediations | PDF / Goldbit-Documents mirror drift risk |
| Financial planning | Assumption bands documented | Founder-validated raise size and accounts pack incomplete |
| Security ops | Runbooks written | No external assessment; recovery/IR drills not evidenced |

---

## 5. What requires funding

| Need | Why cash is required |
|------|----------------------|
| External smart-contract audit + remediation buffer | Cannot self-attest production safety |
| UK counsel perimeter scoping (+ follow-ups) | Held quote ~£6k+VAT; not instructed |
| IP assignment deed / NDA / raise counsel | Corporate close blockers |
| Founder runway | £0 revenue |
| Production monitoring / keeper / ops tooling | Mainnet checklist FAIL |
| Hardware wallets + spare devices at production grade | Key-management runbook assumes spend/setup |
| Optional pentest / bug bounty | Post-funding |
| Consumer app + regulated partners | Only if counsel confirms an in-scope live path |

**Not a funding requirement:** rebuilding core protocol architecture from scratch.

---

## 6. What requires legal counsel

| Matter | Status today |
|--------|--------------|
| Regulatory **perimeter** (in vs out; permissions if any) | Undecided — **blocking** for confident PASS/raise narrative |
| Token classification **opinion** | Facts only — no opinion |
| Financial promotions review (site/decks if marketing) | Missing |
| IP assignment founder → Ltd | Checklist only — not executed |
| Mutual NDA / term sheet / SHA | Missing (post-interest) |
| Whether/when to attend FCA PASS meeting | Counsel steer: clarify position first |
| Any UK retail / safeguarding product path | Design only — counsel before build-out claims |

**Do not invent** perimeter or token conclusions in docs or pitches.

---

## 7. What requires external partners

| Partner type | Role | Status |
|--------------|------|--------|
| Audit firm | Smart-contract audit report | Engagement letter **Missing** |
| UK crypto/fintech counsel | Perimeter, IP, promotions | Quote held; not engaged |
| Accountant | Filings, tax, management accounts | Confirm as needed |
| Independent Safe signers | Phase 2 Guardian / Governance | Not a real committee today |
| If Path B (in-scope live UK service) | EMI/safeguarding, crypto custodian, KYC/AML vendor | Shortlist/design only — **no signed partners** |
| Optional | Pentest vendor, domain/brand ops vendors | Future |

---

## 8. Domain detail

### 8.1 Product — **28%**

| Strengths | Gaps |
|-----------|------|
| Clear Three Doors story; informational site; illustrative backtest disclosure | No customers; no live onboarding; no LOIs (correctly none) |
| Blueprint proves fee routing on testnet | Landing not a live trading/product surface |

**Partial credit only** for narrative and design — not for go-to-market.

### 8.2 Technology — **70%**

| Strengths | Gaps |
|-----------|------|
| V2 modules + blueprint on Sepolia; validation scripts; manifests; large test suite | No external audit; redemption not on Sepolia; AssetVault not live path; ownership migration pending |
| Audit *package* prepared | Mainnet bytecode/process not ready |

**Ceiling capped** until audit + ownership/ops maturity.

### 8.3 Security — **22%**

| Strengths | Gaps |
|-----------|------|
| Security, access, backup, IR, key-management docs | No audit report, pentest, bug bounty, or secrets-scan artefact in data room |
| Threat model package referenced | Drills / mainnet-specific IR FAIL on checklist |

Policies without external proof and drills stay low.

### 8.4 Governance — **38%**

| Strengths | Gaps |
|-----------|------|
| Honest Phase 1 founder control; authority matrices; migration design | Safes not active owners; no real 3-of-5 committee |
| Key-person risk plan | Cap table/register/IP corporate controls incomplete |

Documentation maturity ≠ decentralised or board-grade control.

### 8.5 Compliance — **28%**

| Strengths | Gaps |
|-----------|------|
| PASS materials; risk register; language remediation in repo | No counsel opinion; AML/privacy not operational |
| Clear “not authorised / no customers” posture when followed | Residual PDF/mirror language drift |

### 8.6 Fundraising — **32%**

| Strengths | Gaps |
|-----------|------|
| Capital plan, use-of-funds, teaser/FAQ/strategy, fundraising PDF pack | Raise terms TBD (correct); Tier-2 DD blocked by CH/IP/NDA |
| Data-room index + gap-closure plan | ~18 P0 items open |

### 8.7 Mainnet readiness — **8%**

From `docs/mainnet/mainnet-readiness-checklist.md`:

| Gate family | Result |
|-------------|--------|
| Audit / remediation | **FAIL** |
| Legal review | **FAIL** |
| Governance / multisig ops | **FAIL** |
| Hardware wallets / key management (for mainnet) | **FAIL** |
| Monitoring / DR drills / communications | **FAIL** |
| **Mainnet deploy authorised?** | **NO** |
| **Public go-live authorised?** | **NO** |

Single-digit score is intentional.

---

## 9. Overclaim watchlist

| Risk | Current posture |
|------|-----------------|
| “9/10 — only FCA left” | Remediated in key MD; watch PDFs / older copies |
| Concrete valuation / % sold in handouts | Networking one-pager → TBD; avoid reintroducing |
| “Multisig governance live” | Phase 1 founder — Safes are future infra |
| “Audit in progress” | Confirm engagement letter before claiming |
| “Architecture complete” read as live UK product | Sepolia protocol only |

---

## 10. What to do next (readiness order)

```text
1. Founder (low cash): CH pack, fill cap table/register, N/A letters, founder CV
2. Fundraise honestly (Tier-0/1) using fundraising pack + truth banner
3. Instruct counsel (perimeter + IP) when cash allows
4. Engage auditor; remediate; re-validate
5. Sepolia ownership/multisig dry-run per key-management runbook
6. Only then reconsider mainnet checklist gates
```

Do **not** schedule expensive regulatory meetings until the position and follow-through cash are clearer.

---

## 11. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 11 July 2026 | Initial whole-repo readiness report with conservative scores |

**Owner:** Ali Niazi Ghadim, Founder  
**Next review:** After counsel instruction decision, audit engagement, or material Sepolia ownership change
