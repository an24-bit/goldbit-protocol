# Goldbit Ltd — Correct Go-Live Sequence (Canonical)

**Company:** Goldbit Ltd · Companies House **17298438**  
**Founder:** Ali Niazi Ghadim  
**Version:** 1.0 · **21 July 2026**  
**Status:** Internal planning lock — **follow this when sequencing live work**

**If chat, Gemini notes, or older decks disagree with this file on go-live order, this file wins.**

**Related truth docs:** `Goldbit-Documents/GOLDBIT-ONE-PAGE-TRUTH.md` · `docs/regulatory/FCA_CASH_OUT_EXIT_BRIEFING.md` · `docs/business/capital-plan/`

---

## 0. Current state (do not skip)

| Fact | Status |
|------|--------|
| Network | Ethereum **Sepolia only** — no mainnet |
| UK retail clients | **None** |
| Revenue | **£0** |
| FCA | **Not authorised** · PASS ≠ licence · perimeter **undecided** (counsel) |
| Fee stub | **0.5% in / 0.5% out** proven on Sepolia (`FeeCollector` → `TreasuryManagerV2`) |
| External audit | **Not completed** |
| Live GBP / safeguarding | **Not live** |

---

## 1. What we are *not* doing

These are **wrong** next steps. Do not plan as if they are automatic:

1. **PASS or any FCA meeting ≠ go live worldwide** the next day.  
2. **Do not** turn on “all Web3 + all global retail trading platforms” at once.  
3. **Do not** treat GBIT listings on DEX/CEX as the same as the **client fee product**.  
4. **Do not** assume UK permission = EU / US / “global retail.”  
5. **Do not** promise investors monthly income or repayment from GBIT sales.  
6. **Do not** treat strategy backtest returns (~14.8% model) as **company profit**.  
7. **Do not** treat a £2.5M equity raise as **P&L profit** (it is runway).  
8. **Do not** put £50–100m/year company profit into FCA or investor materials as a current-system forecast.

---

## 2. Three Doors (never merge)

| Door | Who | Instrument | How they exit / pay |
|------|-----|------------|---------------------|
| **A — Equity** | Company investors | Ordinary shares in Goldbit Ltd | Share sale, secondary, M&A — **not** token repayment |
| **B — Clients** | Future platform users | **Goldbit Units** (not GBIT, not shares) | App withdraw; **0.5% in + 0.5% out** corporate fees on that flow |
| **C — GBIT** | Partners / private allocation / grants | **GBIT** ERC-20 | Vesting / OTC / open market — **not** basket redemption |

**Company recurring fee engine = Door B flow × 50 bps in and 50 bps out** (when live and lawful).  
GBIT trading on external venues does **not** automatically pay Goldbit 0.5% per trade.

---

## 3. Correct sequence (phases)

### Phase 0 — Foundation (NOW)

**Goal:** Stay solvent and legally clear while the product is still testnet.

- [ ] Keep public and FCA-facing materials **honest** (Sepolia, £0 revenue, not authorised).  
- [ ] **Counsel:** perimeter — authorisation required vs outside with mitigants.  
- [ ] **Equity raise** (Door A) for runway: audit, legal, founder costs, contingency — not a token sale.  
- [ ] SEIS/EIS only if accountant confirms; **SEIS alone cannot fund a £2.5M round** (SEIS company cap is £250k).  
- [ ] Optional: **adaptive private GBIT sales** from **500k private bucket** only — pre-committed buyers preferred; never as “investor income.”  
- [ ] Finish ownership migration, custody discipline, security hygiene (no keys in git).

**Exit criteria:** Cash runway + written counsel steer on perimeter + honest data room.

---

### Phase 1 — Harden (before any real-user money)

**Goal:** Make the stack safe enough for counsel and (if needed) an FCA gateway.

- [ ] External **smart-contract audit** + remediation.  
- [ ] Mainnet deploy decision only after audit + counsel (not “because PASS went well”).  
- [ ] Ops: monitoring, incident runbooks, pause drills.  
- [ ] If Door B will hold/move client value as designed: custody / safeguarding / payment partners as counsel requires.  
- [ ] Do **not** call `VestingFactory.createGrant` until grant letters + register ready.

**Exit criteria:** Audit closed (or accepted residual risk in writing) + partner shortlist + go-live checklist signed by founder (+ counsel where required).

---

### Phase 2 — Regulatory path (only as counsel directs)

**Goal:** Lawful UK posture — not maximum geography.

- [ ] If counsel says **outside perimeter:** document structure, promotions limits, no unlawful financial promotions.  
- [ ] If counsel says **authorisation needed:** prepare gateway application; narrow permissions first.  
- [ ] PASS (if used) = **conversation / feedback**, not permission to take retail money.  
- [ ] Financial promotions review before any UK marketing of a live product.

**Exit criteria:** Written path (outside **or** authorised / appointed-rep style) cleared with counsel.

---

### Phase 3 — Soft live (narrow)

**Goal:** First real Door B fees — small, controlled, UK-first (or counsel’s geography).

- [ ] Enable **limited** client onboarding (caps on users, amounts, features).  
- [ ] Live **0.5% deposit + 0.5% withdrawal** on **that** platform flow only.  
- [ ] Prove treasury routing, redemption/withdraw path, support, incident response.  
- [ ] **No** “list GBIT on every exchange” as a launch requirement.  
- [ ] **No** EU/US/global retail push in this phase.

**Exit criteria:** Stable soft-live metrics + no material incident + fees actually collecting as designed.

---

### Phase 4 — Scale fees (company P&L)

**Goal:** Make **platform fees** the main company engine; shrink token-sale dependence.

- [ ] Grow Door B volume (FLOW) under the same fee model.  
- [ ] Adaptive private sales only if cash shortfall remains (preserve leftover GBIT).  
- [ ] Reinvest early profits; dividends are optional later — not a pre-seed pitch lead.  
- [ ] Company net ≈ `(Door B FLOW × 0.5%) + optional private GBIT cash − opex`.

**Planning honesty:** Fee-only Year 1 profit needs large FLOW (~tens–hundreds of £m). Early “profit” may be hybrid (tokens + fees). Equity is runway, not revenue.

**Exit criteria:** Fees cover opex in a normal month without forced token dumps.

---

### Phase 5 — Optional expansions (each separate workstream)

Only after Phase 3–4 are stable. Each needs its own legal/tech plan:

| Expansion | Notes |
|-----------|--------|
| More UK features / higher limits | Still Door B |
| GBIT CEX/DEX listings | Door C / market — **not** automatic 0.5% to Goldbit |
| Growth-reserve grants | VestingFactory; letters first |
| Other countries | New regulatory analysis each time |
| New fee types (e.g. AUM) | **Not** in current FeeCollector — redesign + counsel |

---

## 4. Money rules (keep straight)

| Question | Answer |
|----------|--------|
| How does the **company** earn recurring fees? | Door B: **0.5% in + 0.5% out** on client platform flow |
| Does listing GBIT everywhere pay 0.5%? | **No** |
| Can private GBIT sales fund early years? | **Yes, optionally** — one-off cash; adaptive; private bucket first |
| Does £2.5M equity = profit? | **No** — balance-sheet cash / runway |
| Best path to not go under pre-fees? | Equity + tight opex + adaptive private sales if needed |
| Best path to durable profit? | Lawful Door B volume at 50 bps — not global listing day-one |

---

## 5. One-line operating doctrine

> **Counsel-clear → harden → soft live Door B (0.5% in/out) → scale flow → optional GBIT/listings/geography later. Never merge doors. Never treat PASS as a global retail launch.**

---

## 6. Change log

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 21 Jul 2026 | Initial canonical sequence locked from founder planning + FCA-aligned Three Doors / fee stub |
