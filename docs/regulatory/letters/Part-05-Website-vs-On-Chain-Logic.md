# Part 5 — Website, Backtest, and On-Chain Logic (What Matches)

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 5 of 6  
**Date:** 17 June 2026  

---

Dear Reader,

Visitors to the Goldbit landing page see a historical chart, a live-style NAV panel, and a scenario calculator. This letter explains what those pieces are, and how they relate — and do not relate — to the Sepolia smart contracts.

**What the historical chart is**

The backtest chart is built from a long-running **offline simulation** (`backtest-negative-momentum.mjs`). It uses public historical price proxies for gold, bonds, stablecoins, crypto, and metals. Month by month, the script applies the same mandate weights and the same seven percent trailing drawdown rule described in the whitepaper: when a sleeve breaches, the model moves that sleeve’s weight into cash safety; when recovery conditions are met, the model resets toward twenty-five twenty-five twenty-five fifteen ten. Small frictions are applied in the model on those events.

This is **illustrative history**. It is not a record of live Goldbit trading. It is not FCA-audited performance. It does not prove future results. The chart on the website reads precomputed JSON output from that simulation — it does not call the Sepolia contracts on each page load.

**What aligns with on-chain logic**

The following elements are intentionally consistent between website, backtest script, and testnet contracts:

- Mandate weights: twenty-five percent gold, twenty-five percent bonds, twenty-five percent cash safety, fifteen percent crypto, ten percent metals.  
- Drawdown trigger: seven percent below the running peak for a sleeve.  
- Conceptual flow: active sleeve → safety exit to cash → recovery → return to mandate.  
- GBIT supply cap narrative: ten million maximum in documentation; ten million enforced on the token contract.

When we say “the site matches the protocol,” we mean the **rule book** matches — not that the chart is executing trades on-chain.

**What does not align — and must be said out loud**

The backtest **frictions** (approximately zero point eight percent on safety exit, zero point five percent on mandate reset) exist in the simulation only. They are not deducted by smart contracts today.

The **LiveVault** NAV and basket tiles use live or fallback spot prices from CoinGecko and Chainlink to compute an **illustrative index** — a weighted sum of marks for display. That dashboard is **not wired** to Sepolia. Refreshing the NAV does not update RulesEngineV2 or trigger safety exits on testnet.

The **scenario slider** (tokens, entry price, hold period, illustrative multiples) uses precomputed momentum statistics from the backtest. It shows **hypothetical outcomes** for conversations. It is not a promise of return and not an on-chain redemption value.

Phase 1 **loyalty** overlays in the chart (token-count uplift illustrations) are storytelling aligned with the rewards module’s design direction. They are not live yield paid to site visitors.

**How to describe the site to FCA or investors**

“The website demonstrates the mandate and runs an illustrative historical simulation using public data. Our testnet contracts implement the rule states and planning logic separately. We do not claim the chart is live audited performance or that the NAV widget controls the protocol.”

**Landing page regulatory copy (updated June 2026)**

The site banner and footer now state that Goldbit is in a research and prototype phase, is not FCA-authorised, is not live trading, and is preparing for the UK FSMA crypto pathway via FCA PASS — without claiming approval. Innovation Pathways and Regulatory Sandbox are **not** described as active routes for new crypto applications.

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Next: Part 6 — FCA PASS and UK Regulatory Position*

---

*See also: Part 7 — Cash-Out, Exit, and Liquidity*
