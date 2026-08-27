# Part 1 — What Goldbit Is (and What It Is Not)

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 1 of 6  
**Date:** 17 June 2026  
**Author:** Ali Niazi, Founder  
**Audience:** Internal store · counsel · FCA PASS · investor diligence  

---

Dear Reader,

This letter explains what Goldbit is today, in plain language, without marketing language and without claiming approvals we do not have.

Goldbit is a project to build a **rules-based digital asset framework**. The idea is simple: instead of asking people to trust opaque portfolio decisions, the project encodes risk rules — how much of a portfolio sits in each asset sleeve, when a sleeve should move to cash safety after a dip, and when it may return to the normal mix — as logic that can be reviewed, tested, and (on testnet) expressed in smart contracts.

The token associated with the project is **GBIT**. It is a fixed-supply ERC-20 token with a maximum of ten million units enforced on the blockchain. GBIT is **not** a stablecoin. It does **not** promise a peg. It is **not** backed by gold, bonds, or other portfolio assets held in the protocol today. Anyone who describes GBIT as “backed by the basket” would be wrong for the current build.

**What exists today**

Goldbit’s engineering work is deployed and validated on **Ethereum Sepolia testnet only**. Mainnet is not deployed. There is no public token sale. There is no live UK retail product. The website is informational: it explains the mandate, shows an illustrative historical simulation, and collects waitlist expressions of interest. The waitlist is not an investment offer.

On testnet, the protocol includes modules for oracle price reads, drawdown and recovery rules, allocation target weights, treasury fee splitting (if fees are sent to the contract), loyalty reward claims from a pre-funded pool, founder-controlled governance with a forty-eight-hour timelock, and a global emergency pause. These have been validated internally with automated tests and structured validation runs.

**What does not exist today**

Goldbit does **not** custody user money or user portfolio assets on-chain. There is no AssetVault in the live testnet stack that holds customer gold, bitcoin, or bonds. The allocation engine does **not** execute trades. It can compute a rebalance **plan** — the difference between target weights and a supplied current allocation — but nothing in the current contracts buys, sells, or swaps assets.

There is no fiat on-ramp or off-ramp in the protocol. There is no decentralised autonomous organisation running the project in Phase 1: a single founder-controlled address owns the administrative functions. Gnosis Safe multisigs exist on testnet but are inactive. An external smart-contract security audit has been prepared for but **not completed**.

**Why this matters for honesty**

Goldbit is best described today as **research, prototype, and testnet validation** — not a live fund, not a regulated product, and not FCA-authorised. The project is preparing for engagement with the UK regulatory pathway through the FCA’s Pre-Application Support Service (PASS) and, if counsel confirms we are in scope, the FSMA cryptoasset authorisation gateway opening in late 2026. That preparation does not constitute approval.

If you remember one sentence: **Goldbit is building transparent rules for portfolio risk on testnet; it is not holding investor assets or running live trading for UK consumers.**

The following parts of this letter series explain how each piece of the logic works in detail.

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Next: Part 2 — Portfolio Rules, Rebalancing, and the 7% Safety Logic*
