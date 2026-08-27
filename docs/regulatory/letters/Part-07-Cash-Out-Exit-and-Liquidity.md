# Part 7 — Cash-Out, Exit, and Liquidity (Investors, Users, and the FCA)

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 7 of 7  
**Date:** 4 July 2026 (updated)  
**Author:** Ali Niazi, Founder  
**Audience:** Investors · FCA PASS · UK counsel · diligence partners  

---

Dear Reader,

This letter answers: **“How do investors and users get cashed out — on what platform, and how exactly?”**

Goldbit has a **designed, coded, and tested** liquidity architecture. UK consumer launch follows audit and FCA authorisation; the **product model and on-chain redemption path are defined now**.

**Full architecture:** `docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md`  
**On-chain modules:** `ClientShareLedgerV1` · `RedemptionManagerV1`  
**Tests:** `test/liquidity/RedemptionFlow.test.js`

---

## 1. The answer in one paragraph

**Platform clients** use the **Goldbit app**. They hold **Goldbit Units** (pro-rata client pool — not GBIT, not company shares). When they want their money, they tap **Withdraw**: up to **25% instant** from the cash/USDC buffer (target ~15 minutes), remainder **same business day** (max 24h SLA) to their **UK bank (FPS) or wallet**. On-chain: `RedemptionManagerV1.requestRedemption` → instant leg → settlement operator fulfils standard leg → units burned.

**Equity investors** hold **ordinary shares in Goldbit Ltd** — they exit via **normal private company routes** (secondary sale, acquisition, IPO, buyback) through SeedLegals / brokers — separate from the client app.

**GBIT token holders** sell GBIT on external markets if listed — GBIT is **not** the client withdrawal instrument and is **not** redeemable for the basket.

---

## 2. Three groups — three exit paths

| Group | What they hold | Platform | How they cash out |
|-------|---------------|----------|-------------------|
| **Platform client** | **Goldbit Units** | **Goldbit app** | Withdraw → instant 25% + standard leg → bank/wallet |
| **Equity investor** | Goldbit Ltd shares | Private markets | Share sale / M&A / IPO / buyback |
| **GBIT holder** | Project token | External exchange | Sell to counterparty — not basket redemption |

---

## 3. Client cash-out — step by step

### Deposit (money in)

1. Client passes KYC/AML in **Goldbit app**  
2. Pays GBP (Open Banking / FPS) or crypto via **FCA-authorised partners**  
3. Money held in **segregated safeguarding** — not house money  
4. Custodian mints **Goldbit Units** on `ClientShareLedgerV1`  
5. NAV published daily via `updateNavPerShare`

### Withdraw (money out) — **any time, no lock-up**

1. Client taps **Withdraw** → `requestRedemption(shares)`  
2. **Instant leg:** up to 25% of NAV from USDC/cash buffer → client wallet or GBP via payment partner  
3. **Standard leg:** settlement operator sells pro-rata assets → pays remainder → `fulfillStandardRedemption` → units burned  
4. Client receives full NAV value — target **same business day**

| Withdraw £10,000 | Instant (~15 min) | Standard (same day) |
|------------------|-------------------|---------------------|
| | Up to £2,500 | £7,500 |

---

## 4. What “safety exit” means (portfolio rule — not client cash-out)

When a sleeve drops **7% below peak**, `RulesEngineV2` fires **safety exit** — a **risk rule** moving that sleeve toward cash in the mandate. This protects the **pool**; it is separate from a **client pressing Withdraw**.

Client cash-out is always via **RedemptionManagerV1**, subject to safeguarding and SLA — not blocked by sleeve drawdown unless **global pause** (and even then, **queued redemptions still fulfil**).

---

## 5. Emergency pause — clients can still get paid

| State | New deposits | New withdrawals | Pending withdrawals |
|-------|--------------|-----------------|---------------------|
| NORMAL | Yes | Yes | Processing |
| PAUSED | No | No | **Still fulfilled** |

Client money stays in **segregated accounts** at authorised partners. Pause stops new risk — it does **not** trap client money.

---

## 6. Equity investors

| Exit | Mechanism |
|------|-----------|
| Secondary | Transfer shares per SHA |
| Acquisition | Company sale |
| IPO | Future listing |
| Buyback | Board-approved |

Fundraise: **£2.5M for 5% ordinary shares** — not GBIT, not Goldbit Units.

---

## 7. FCA — what we will demonstrate at gateway

| Topic | Goldbit design |
|-------|----------------|
| Client money | Segregated safeguarding (bank/EMI partner) |
| Custody | Authorised crypto custodian |
| Redemption | Instant 25% + 24h SLA — coded in `RedemptionManagerV1` |
| Fair value | Daily NAV on-chain + audit trail |
| Stress | Pause preserves client return path |
| Authorisation | FSMA cryptoasset gateway (September 2026 – February 2027) |

---

## 8. External briefing — suggested wording

Use the script that matches your audience. **Do not claim live UK product or FCA authorisation.**

**FCA / regulatory meetings:**

> “Goldbit has three separate exit paths. In the designed future model, platform clients would hold Goldbit Units and withdraw through an app — up to twenty-five percent instant from a cash buffer, remainder same business day. That design is coded in our redemption contracts. Any UK live operation would follow counsel advice and, if required, the appropriate regulatory permissions — nothing is authorised or live today. Equity investors exit through ordinary company shares — separate from the client product. GBIT grants exit on the open market only. Today we are on Sepolia testnet with fee routing proven on-chain; safeguarding and live GBP rails would follow only if a counsel-approved live path requires them.”

**Investors / technical diligence:**

> “Three doors: company shares for equity, Goldbit Units for the future client app, GBIT grants for partners. Client cash-out is designed as instant buffer plus same-day settlement — integration tests passing, Sepolia fee stub live. Equity exit is off-chain. Not FCA-authorised yet; not live UK retail.”

**Partners / general external meetings:**

> “In the designed future model, clients would use an app and hold Goldbit Units in a segregated pool with a regulated partner. Instant buffer and same-day settlement are design targets in our test contracts. No clients, no safeguarding partner, and no FCA authorisation today. External audit is planned before any mainnet or client launch. Equity investors exit through normal company shares — separate from the client product.”

---

## 9. Implementation status

| Item | Status |
|------|--------|
| Architecture document | ✅ |
| `ClientShareLedgerV1` + `RedemptionManagerV1` | ✅ Coded + integration tests passing |
| `FeeCollector` + `ClientPoolLedgerStub` | ✅ Deployed Sepolia (fee routing proof) |
| Full liquidity stack Sepolia deploy | Post-audit tranche |
| Safeguarding partner live | Post-funding Phase 3 |
| UK consumer launch | **Only after counsel confirms path and any required permissions** |

**Sepolia fee proof (July 2026):** FeeCollector `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` · ClientPoolLedgerStub `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053`

---

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Technical: `LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md` · `REDEMPTION_OPERATIONS_RUNBOOK.md`*
