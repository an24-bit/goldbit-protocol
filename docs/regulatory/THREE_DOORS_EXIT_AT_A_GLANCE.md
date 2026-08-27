# Three Doors — Exit at a Glance

**Goldbit Ltd · CH 17298438 · FCA reference sheet · July 2026**

---

## One table — three exit paths (never merged)

| | **Door A — Equity** | **Door B — Client** | **Door C — GBIT grant** |
|---|---------------------|---------------------|-------------------------|
| **Who** | Company investors | Platform users | Strategic partners |
| **Instrument** | Ordinary shares | **Goldbit Units** | **GBIT** (fixed supply) |
| **Platform** | Private markets / SHA | **Goldbit app** | External market |
| **Cash out how** | Share sale, M&A, IPO, buyback | Withdraw → instant ≤25% + standard leg → bank/wallet | Vesting → sell on market |
| **On-chain today** | N/A (off-chain) | Fee stub on Sepolia | VestingFactory (0 grants) |
| **Live UK offering** | Fundraise in progress | **Only after counsel confirms path** | Grants when letters ready |
| **FCA relevance** | Financial promotion / investment law | **Counsel: permissions + safeguarding if in scope** | Cryptoasset classification |

---

## Door B client withdrawal (design target)

```text
Withdraw request
    ├── Instant leg:  ≤25% from cash/USDC buffer  (~15 min target)
    └── Standard leg: remainder via asset settlement (same day, max 24h)
Corporate fee: 50 BPS on deposit + 50 BPS on withdrawal → treasury
```

**Money source:** client pool + buffer only — **not** equity fundraise, **not** GBIT treasury.

**Emergency pause:** new withdrawals blocked; **pending redemptions still fulfil**; client money segregated.

---

## Status today

| | |
|---|---|
| UK customers | **None** |
| FCA authorisation | **Not held** |
| Full redemption on Sepolia | Post-audit deploy |
| Fee routing proof | **Live Sepolia** — FeeCollector + ClientPoolLedgerStub |
| Integration tests | **Passing** — RedemptionManagerV1 flow |

---

## 30-second FCA answer

> “Clients hold Goldbit Units and withdraw through our app — twenty-five percent instant, rest same day. Equity investors exit through company shares. GBIT partners exit on the open market after vesting. Three separate doors, documented and coded, live consumer product after authorisation.”

**Ali Niazi** · gulf947@googlemail.com · 07886 615071

*Not FCA-approved · not an investment offer · testnet proof only today.*
