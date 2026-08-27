# Goldbit Ltd — Risk Management Framework

**Company:** Goldbit Ltd · Companies House **17298438**  
**Version:** 1.0 · **11 July 2026**  
**Owner (framework):** Ali Niazi Ghadim, Founder  
**Status:** Startup risk framework — **documentation only**

**Operating assumptions (current state):**

| Assumption | Status |
|------------|--------|
| Network | **Sepolia testnet only** |
| UK customers | **None** |
| Live financial product | **None** |
| FCA authorisation | **Not obtained** · **not claimed** |
| Mainnet | **Not deployed** |
| External smart-contract audit | **Not completed** |
| Revenue | **£0** |

**Disclaimer:** Internal risk planning. Not legal advice. Not an investment offer. Not FCA approval or a statement that Goldbit is authorised. Likelihood and impact ratings are **founder assessments** for planning; they should be reviewed with counsel and updated as the business changes.

---

## 1. Purpose

This framework identifies material risks to Goldbit Ltd while the company remains a **pre-revenue, testnet-only** builder. It supports:

- Founder decision-making  
- Investor / counsel diligence conversations  
- Preparation for a clearer regulatory position (perimeter scoping) before any PASS meeting  

It does **not** assert that controls are complete or that residual risk is acceptable for a live UK product.

---

## 2. Rating scales

### Likelihood

| Rating | Meaning |
|--------|---------|
| **Low** | Unlikely in the next 12 months under current (testnet / no-customers) posture |
| **Medium** | Plausible if funding, marketing, or scope expands carelessly |
| **High** | Likely without active mitigation |

### Impact

| Rating | Meaning |
|--------|---------|
| **Low** | Limited operational disruption; recoverable with founder time |
| **Medium** | Material delay, cost, or credibility damage |
| **High** | Threat to company viability, legal exposure, or irreversible loss of trust |

### Risk score (for register)

**Score** = Likelihood × Impact, using L=1, M=2, H=3 → range **1–9**.

| Score | Priority |
|-------|----------|
| 1–2 | Monitor |
| 3–4 | Manage |
| 6 | Priority |
| 9 | Critical |

---

## 3. Risk categories (detail)

### 3.1 Regulatory risks

#### R-01 — Perimeter / activities misclassification

| Field | Content |
|-------|---------|
| **Description** | Goldbit’s model (on-chain rules, GBIT token, website, future UK product ideas) may be treated as regulated crypto or FSMA activities (e.g. arranging deals, investment advice, issuing, safeguarding) even while non-custodial. |
| **Likelihood** | Medium |
| **Impact** | High |
| **Mitigation** | Pause PASS until counsel perimeter scoping; avoid UK retail onboarding; no investment-advice language; no arranging users to execution/custody; document non-custodial / signals-only model; engage UK crypto counsel when funded. |
| **Owner** | Founder (Ali Niazi) · Counsel when engaged |

#### R-02 — Premature or poorly prepared FCA engagement

| Field | Content |
|-------|---------|
| **Description** | Attending PASS or applying at gateway without a clear “permissions needed / not needed” story may expand regulatory scope or create a poor first impression. |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Follow counsel advice: finalise regulatory position first; prepare capital plan, risk framework, senior officer list, AML structure drafts; request later PASS slot if offered too early. |
| **Owner** | Founder |

#### R-03 — Financial promotions / marketing breach

| Field | Content |
|-------|---------|
| **Description** | Website, waitlist, investor materials, or social posts may be treated as promoting cryptoassets or investments to UK persons without appropriate permissions or exemptions. |
| **Likelihood** | Medium |
| **Impact** | High |
| **Mitigation** | Research/prototype framing; no “buy GBIT” UK retail offer; clear disclaimers; no performance promises; legal review of promotions before any product launch; language audit of landing page and decks. |
| **Owner** | Founder · Counsel when engaged |

#### R-04 — Confusing equity raise with token offering

| Field | Content |
|-------|---------|
| **Description** | Mixing company share fundraising with GBIT token messaging could create securities / promotions / unfair-trading risk. |
| **Likelihood** | Low (if disciplined) / Medium (if messaging slips) |
| **Impact** | High |
| **Mitigation** | Keep Three Doors separate; raise **company equity only** in investor talks; no public token sale assumed; document use of proceeds for company costs (audit, legal, ops). |
| **Owner** | Founder |

---

### 3.2 Smart contract risks

#### S-01 — Undiscovered protocol bug

| Field | Content |
|-------|---------|
| **Description** | Despite 312 tests and Sepolia validation, logic bugs, economic edge cases, or integration faults may remain. Harm is limited on testnet; catastrophic if migrated to mainnet without audit. |
| **Likelihood** | Medium (undiscovered issues exist in most unaudited systems) |
| **Impact** | Low on Sepolia · **High** if mainnet without audit |
| **Mitigation** | Keep Sepolia-only until external audit + remediation; no AssetVault holding real assets; freeze protocol changes unless defect found; commission audit when funded. |
| **Owner** | Founder (engineering) |

#### S-02 — Oracle / feed failure or manipulation

| Field | Content |
|-------|---------|
| **Description** | Incorrect prices could trigger wrong safety/recovery states. On Sepolia, impact is experimental; on mainnet, could mis-signal strategy rules. |
| **Likelihood** | Medium |
| **Impact** | Medium (testnet) · High (if live signals drive real actions) |
| **Mitigation** | Failover design in OracleManagerV2; validate feeds on Sepolia; do not wire live customer money to signals; review oracle assumptions in audit. |
| **Owner** | Founder (engineering) |

#### S-03 — Admin key / governance misuse

| Field | Content |
|-------|---------|
| **Description** | Phase 1 founder-controlled governance and deployer powers could be abused or keys lost/compromised, changing config after timelock. |
| **Likelihood** | Medium |
| **Impact** | High |
| **Mitigation** | 48-hour timelock on config; emergency pause; plan hardware wallets / optional multisig before mainnet; minimise privileged actions; document authority matrix. |
| **Owner** | Founder |

#### S-04 — Premature mainnet deployment

| Field | Content |
|-------|---------|
| **Description** | Deploying unaudited contracts to mainnet under funding or marketing pressure. |
| **Likelihood** | Low–Medium (founder discipline dependent) |
| **Impact** | High |
| **Mitigation** | Written rule: no mainnet before audit + counsel path; no credit-funded rush; track as go/no-go gate. |
| **Owner** | Founder |

---

### 3.3 Operational risks

#### O-01 — Single-operator / process failure

| Field | Content |
|-------|---------|
| **Description** | Solo founder runs deploy scripts, keeper, docs, and compliance. Illness, burnout, or error can stop progress or cause misconfiguration. |
| **Likelihood** | High |
| **Impact** | Medium |
| **Mitigation** | Written runbooks; password/key backups (offline); prioritise sleep/health; defer non-critical work; document SOPs before scaling. |
| **Owner** | Founder |

#### O-02 — Documentation drift

| Field | Content |
|-------|---------|
| **Description** | Website, PASS pack, investor decks, and contracts diverge (addresses, recovery rule, custody claims). |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Treat `GOLDBIT-ONE-PAGE-TRUTH` / canonical system docs as source of truth; sync scripts; language audit after material changes. |
| **Owner** | Founder |

#### O-03 — Funding shortfall / runway exhaustion

| Field | Content |
|-------|---------|
| **Description** | No revenue; legal and audit are cash-gated; accelerator rejection (Alliance) reduces near-term optionality. |
| **Likelihood** | High |
| **Impact** | High |
| **Mitigation** | Capital plan with conservative assumptions; no debt for legal; hold counsel quote; lean burn; pursue equity only when ready. |
| **Owner** | Founder |

#### O-04 — Keeper / monitoring gap

| Field | Content |
|-------|---------|
| **Description** | Automated watcher may fail or stop; on Sepolia this is ops quality; on mainnet it could leave rules unapplied. |
| **Likelihood** | Medium |
| **Impact** | Low (Sepolia) · Medium–High (mainnet) |
| **Mitigation** | Keep testnet expectations honest; production monitoring budget in capital plan before mainnet; incident runbooks. |
| **Owner** | Founder |

---

### 3.4 Cybersecurity risks

#### C-01 — Private key / credential compromise

| Field | Content |
|-------|---------|
| **Description** | Theft or leak of deployer, treasury-related, or founder wallet keys; or `.env` secrets in repo/backups. |
| **Likelihood** | Medium |
| **Impact** | High |
| **Mitigation** | Never commit secrets; use gitignored env files; hardware wallets before mainnet; rotate keys if exposure suspected; minimise hot-key use. |
| **Owner** | Founder |

#### C-02 — Website / domain compromise

| Field | Content |
|-------|---------|
| **Description** | Landing page or DNS hijack could show false offers, phishing, or fake “presale” content attributed to Goldbit. |
| **Likelihood** | Low–Medium |
| **Impact** | Medium–High |
| **Mitigation** | Strong registrar/host accounts (2FA); no live purchase flows; clear “not an offer” posture; monitor site content. |
| **Owner** | Founder |

#### C-03 — Phishing / social engineering

| Field | Content |
|-------|---------|
| **Description** | Attacks targeting founder email (e.g. fake investors, fake FCA, fake counsel) to induce transfers or disclosure. |
| **Likelihood** | Medium |
| **Impact** | High |
| **Mitigation** | Verify counterparties out-of-band; never send keys; scepticism on urgent payment requests; use known counsel/investor channels. |
| **Owner** | Founder |

---

### 3.5 Liquidity risks

#### L-01 — Illiquid or non-existent GBIT market (if mainnet)

| Field | Content |
|-------|---------|
| **Description** | GBIT may have little or no secondary liquidity. Users may be unable to exit. **Today:** testnet only — no real liquidity market for customers. |
| **Likelihood** | High (if token marketed as liquid without depth) |
| **Impact** | High (if UK users onboarded) · Low (current: no customers) |
| **Mitigation** | Do not promise liquidity; no UK retail product; disclose that exit depends on third-party markets; no Goldbit custody/redemption of user cash today. |
| **Owner** | Founder |

#### L-02 — Company cash liquidity (runway)

| Field | Content |
|-------|---------|
| **Description** | Goldbit Ltd may lack cash for audit, counsel, or ops. Distinct from token liquidity. |
| **Likelihood** | High |
| **Impact** | High |
| **Mitigation** | Capital plan + runway CSV; stage spend (scoping before full legal programme); contingency reserve when funded. |
| **Owner** | Founder |

#### L-03 — Overstated redemption / cash-out narrative

| Field | Content |
|-------|---------|
| **Description** | Materials may imply easy cash-out or asset-backed redemption while product is testnet-only and non-custodial. |
| **Likelihood** | Medium |
| **Impact** | Medium–High |
| **Mitigation** | Align cash-out docs with One Page Truth; state “sell on third-party markets / no Goldbit custody”; freeze misleading copy. |
| **Owner** | Founder |

---

### 3.6 Counterparty risks

#### P-01 — Counsel / vendor dependency

| Field | Content |
|-------|---------|
| **Description** | Progress depends on external counsel (e.g. scoping quote held) and future audit firms. Delays, cost overruns, or unavailability stall the roadmap. |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Hold quotes in writing; get 2–3 audit quotes when funded; do not rely on unpaid legal work; maintain DIY perimeter discipline meanwhile. |
| **Owner** | Founder |

#### P-02 — Future custody / execution partner failure (Route B)

| Field | Content |
|-------|---------|
| **Description** | If Goldbit later uses a regulated partner for custody/execution, partner outage, insolvency, or mis-service could harm users. **Not live today.** |
| **Likelihood** | Low (no partner live) |
| **Impact** | High (if live) |
| **Mitigation** | Do not launch Route B without counsel + due diligence; contractual SLAs; no client assets at Goldbit; defer until funded and authorised path clear (if required). |
| **Owner** | Founder · future Ops |

#### P-03 — Hosting / RPC / infrastructure provider outage

| Field | Content |
|-------|---------|
| **Description** | Netlify, RPC endpoints, or email providers fail; site or keeper degraded. |
| **Likelihood** | Medium |
| **Impact** | Low–Medium |
| **Mitigation** | Document recovery steps; backup RPC options before mainnet; accept testnet downtime as non-critical. |
| **Owner** | Founder |

#### P-04 — Accelerator / investor process risk

| Field | Content |
|-------|---------|
| **Description** | Rejections (e.g. Alliance) or slow inbound processes create false urgency or demotivation leading to bad financial decisions (e.g. debt). |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Treat accelerators as optional; no credit-card funding for legal; measure progress by audit/counsel milestones, not cohort admissions. |
| **Owner** | Founder |

---

### 3.7 Key person risks

#### K-01 — Founder incapacity or departure

| Field | Content |
|-------|---------|
| **Description** | Solo founder holds product knowledge, keys access patterns, FCA correspondence, and investor relationships. Loss of founder stalls the company. |
| **Likelihood** | Low–Medium |
| **Impact** | High |
| **Mitigation** | Written docs in `Goldbit-Documents` / repo; emergency contact plan; encrypted key recovery instructions stored safely offline (not in git); consider future co-signer/multisig. |
| **Owner** | Founder |

#### K-02 — Knowledge concentration in unaudited systems

| Field | Content |
|-------|---------|
| **Description** | Critical operational knowledge exists mainly in founder memory and scattered docs. |
| **Likelihood** | High |
| **Impact** | Medium |
| **Mitigation** | Maintain A–Z status, capital plan, runbooks, authority matrix; periodic doc sync. |
| **Owner** | Founder |

---

### 3.8 Reputation risks

#### E-01 — Overclaiming (licence, returns, asset backing)

| Field | Content |
|-------|---------|
| **Description** | Public claims of FCA approval, guaranteed returns, or physical asset backing would destroy trust and create regulatory risk. |
| **Likelihood** | Low if disciplined · High if marketing drifts |
| **Impact** | High |
| **Mitigation** | Mandatory disclaimers; One Page Truth supremacy; review all external copy; ban “approved”, “guaranteed”, “backed by gold” language unless factually true and counsel-cleared. |
| **Owner** | Founder |

#### E-02 — Testnet / demo misunderstood as live product

| Field | Content |
|-------|---------|
| **Description** | Users or press may believe Sepolia contracts or site charts are live invested capital. |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Explicit “testnet only / illustrative backtest / not wired to contracts” on site and decks; no customer onboarding. |
| **Owner** | Founder |

#### E-03 — Association with hype / scam narratives

| Field | Content |
|-------|---------|
| **Description** | Broader crypto market scandals or poorly worded Goldbit posts could tar the brand. |
| **Likelihood** | Medium |
| **Impact** | Medium |
| **Mitigation** | Conservative public voice; no paid influencer hype; factual engineering and UK company posture. |
| **Owner** | Founder |

---

## 4. Risk register (summary table)

| ID | Category | Risk | Likelihood | Impact | Score | Priority | Owner | Status |
|----|----------|------|------------|--------|-------|----------|-------|--------|
| R-01 | Regulatory | Perimeter misclassification | M | H | 6 | Priority | Founder / Counsel | Open |
| R-02 | Regulatory | Premature FCA engagement | M | M | 4 | Manage | Founder | Open — PASS deferred |
| R-03 | Regulatory | Financial promotions breach | M | H | 6 | Priority | Founder / Counsel | Open |
| R-04 | Regulatory | Equity vs token messaging mix | M | H | 6 | Priority | Founder | Open |
| S-01 | Smart contract | Undiscovered bug | M | H* | 6* | Priority | Founder | Open — Sepolia only |
| S-02 | Smart contract | Oracle failure / manipulation | M | M | 4 | Manage | Founder | Open |
| S-03 | Smart contract | Admin key / governance misuse | M | H | 6 | Priority | Founder | Open |
| S-04 | Smart contract | Premature mainnet | M | H | 6 | Priority | Founder | Open — gate held |
| O-01 | Operational | Single-operator failure | H | M | 6 | Priority | Founder | Open |
| O-02 | Operational | Documentation drift | M | M | 4 | Manage | Founder | Open |
| O-03 | Operational | Funding / runway shortfall | H | H | 9 | Critical | Founder | Open |
| O-04 | Operational | Keeper / monitoring gap | M | L | 2 | Monitor | Founder | Open (Sepolia) |
| C-01 | Cybersecurity | Key / credential compromise | M | H | 6 | Priority | Founder | Open |
| C-02 | Cybersecurity | Website / domain compromise | M | M | 4 | Manage | Founder | Open |
| C-03 | Cybersecurity | Phishing / social engineering | M | H | 6 | Priority | Founder | Open |
| L-01 | Liquidity | Illiquid GBIT (if marketed) | H | L** | 3 | Manage | Founder | Contained — no customers |
| L-02 | Liquidity | Company cash runway | H | H | 9 | Critical | Founder | Open |
| L-03 | Liquidity | Overstated cash-out narrative | M | M | 4 | Manage | Founder | Open |
| P-01 | Counterparty | Counsel / vendor dependency | M | M | 4 | Manage | Founder | Open |
| P-02 | Counterparty | Future custody partner failure | L | H | 3 | Monitor | Founder | N/A live |
| P-03 | Counterparty | Infra provider outage | M | L | 2 | Monitor | Founder | Open |
| P-04 | Counterparty | Accelerator / investor process | M | M | 4 | Manage | Founder | Open |
| K-01 | Key person | Founder incapacity | M | H | 6 | Priority | Founder | Open |
| K-02 | Key person | Knowledge concentration | H | M | 6 | Priority | Founder | Open |
| E-01 | Reputation | Overclaiming | M | H | 6 | Priority | Founder | Open |
| E-02 | Reputation | Testnet mistaken for live | M | M | 4 | Manage | Founder | Open |
| E-03 | Reputation | Hype / scam association | M | M | 4 | Manage | Founder | Open |

\* **S-01 impact:** treated as **High** for planning because mainnet without audit would be severe; current Sepolia exposure is lower.  
\*\* **L-01 impact:** **Low** under current “no UK customers” assumption; becomes **High** if retail is onboarded without liquidity honesty.

---

## 5. Top risks (focus now)

| Rank | ID | Why it matters now |
|------|-----|--------------------|
| 1 | O-03 / L-02 | No revenue; audit and counsel are cash-gated |
| 2 | R-01 / R-03 | Perimeter and promotions can “slip” Goldbit into authorisation unnecessarily |
| 3 | S-04 / S-01 | Mainnet without audit is the largest technical cliff |
| 4 | C-01 / K-01 | Keys and solo-founder concentration |
| 5 | E-01 | One overclaim can undo years of honest docs |

---

## 6. Control principles (current phase)

1. **Sepolia only** until audit + legal path allow otherwise.  
2. **No UK customers** and **no live financial product**.  
3. **Never claim FCA authorisation.**  
4. **Equity ≠ GBIT.**  
5. **No debt for legal** if it endangers personal solvency.  
6. **PASS only after regulatory position is clearer.**  
7. **Honesty in public materials** over growth hype.

---

## 7. Review cadence

| Trigger | Action |
|---------|--------|
| Quarterly | Re-rate likelihood/impact; update register |
| Before PASS meeting | Full review with counsel |
| Before mainnet | Re-open S-* and C-* as Critical gates |
| After any funding close | Update O-03 / L-02; fund mitigations |
| After material website/marketing change | Check R-03 / E-01 / E-02 |

---

## 8. Related documents

| Doc | Location |
|-----|----------|
| Capital plan | `docs/business/capital-plan/` |
| Execution & custody model (Route B) | `docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md` |
| Authority / governance | `docs/governance/` |
| One-page truth (external honesty) | Goldbit-Documents `GOLDBIT-ONE-PAGE-TRUTH` |

---

## 9. Document control

| Field | Value |
|-------|-------|
| Next review | After counsel perimeter scoping or next funding event |
| Classification | Internal · share with counsel/investors as appropriate |
| Changes | Update register rows; do not delete closed risks — mark **Closed** with date |
