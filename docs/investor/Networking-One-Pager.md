# Goldbit — Networking One-Pager

**Use for:** Investor meetings · FCA / regulatory introductions · industry events · angel / VC diligence

**Regenerate PDF:** `cd Goldbit-Documents/07-Networking-Events && python3 export-networking-handout-pdf.py`

---

## Goldbit Ltd · Companies House 17298438

Rules-based digital asset protocol — **Three Doors** commercial model with engineering validated on **Ethereum Sepolia testnet**.

---

## 30-second pitch

> Goldbit Ltd has **Three separate doors**: **ordinary shares** for equity, **Goldbit Units** for the future client app, **GBIT grants** for strategic partners. Corporate fee **0.5% in and out** routes to treasury — **proven on Sepolia**. Exploring a private company equity raise to fund audit and legal work — **not a token sale**. Live UK consumer offering is **not available**. Next steps include counsel perimeter review, audit, and — only if in scope — any required regulatory permissions.

---

## Three Doors (never merged)

| Door | What it is | Exit |
|------|------------|------|
| **A — Equity** | Ordinary shares in Goldbit Ltd | Off-chain: SHA, secondary, M&A, IPO |
| **B — Client** | Goldbit Units (future app) | Safeguarding partners + pool policy (designed) |
| **C — GBIT grant** | Fixed GBIT from growth reserve | Vesting + open market only — no buyback |

---

## Where we are today

| | |
|---|---|
| Entity | Goldbit Ltd · 17298438 |
| Network | Sepolia testnet only — mainnet not deployed |
| UK customers | None · not FCA-authorised |
| GBIT token sale | Not active · not asset-backed |
| On-chain proof | Core V2 + Blueprint fee routing · **14 contracts Etherscan verified** |
| Tests | **312 passing** |
| Readiness | Testnet engineering and docs advanced — regulatory perimeter, audit, and commercial gates remain |

---

## Company funding (Door A)

| | |
|---|---|
| Offer | **Ordinary shares in Goldbit Ltd** — not GBIT tokens |
| Terms | **TBD** — private equity discussion; no valuation claimed in this handout |
| Use of funds | Audit · UK counsel / perimeter · compliance prep if in scope · runway |

---

## Sepolia proof (select addresses)

| Module | Address |
|--------|---------|
| TreasuryManagerV2 (fees) | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| FeeCollector (50 BPS) | `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` |
| ClientPoolLedgerStub | `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053` |
| GoldbitToken (GBIT) | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |

Explorer: https://sepolia.etherscan.io/

---

## FCA path

- PASS pre-application — submitted June 2026
- Gateway window: **30 Sep 2026 – 28 Feb 2027**
- Innovation Pathways / Sandbox (crypto): not available
- **Live UK consumer offering:** not available — counsel perimeter review and other gates remain

---

## Technical proof

- **312** automated tests passing
- STEP 47 + 48 validation PASS (Sepolia)
- Blueprint live deposit probe PASS (fee → treasury → 5-wallet split)
- Full checklist: `FCA-Launch-Readiness-9-of-10.md`
- Website: https://goldbitlandingpage.netlify.app

---

## Contact

**Ali Niazi** · Founder  
gulf947@googlemail.com · 07886 615071

*Pre-revenue · testnet only · no guaranteed returns · not an investment offer · not FCA-authorised.*
