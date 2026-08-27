# Part 2 — Portfolio Rules, Rebalancing, and the 7% Safety Logic

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 2 of 6  
**Date:** 17 June 2026  

---

Dear Reader,

This letter explains how Goldbit’s portfolio **rules** are designed to work — both in the historical simulation on the website and in the Sepolia testnet contracts.

**The target mix**

Goldbit’s mandate targets a five-sleeve allocation. The default weights are twenty-five percent gold, twenty-five percent government-backed or bond-style assets, twenty-five percent cash or safety assets, fifteen percent bitcoin and ethereum combined, and ten percent silver and platinum. These are expressed on-chain as “basis points” totalling ten thousand (one hundred percent).

This is a **planning framework**. It describes where the portfolio should aim to be when fully invested according to the mandate. It does not mean the protocol currently holds those assets. On testnet, the contracts store the targets and can validate that they sum correctly; they do not hold PAXG, USDC, or BTC in a vault.

**Rebalancing — planning only**

When the system is asked to rebalance, the allocation engine compares the **target** weights to a **current** allocation that is supplied as an input (typically from off-chain portfolio reporting or a future execution layer). For each sleeve it calculates a signed delta: target minus current.

If gold is underweight by one thousand basis points, the plan says “increase gold by ten percentage points.” If USDC is overweight, the plan says “decrease USDC.” The contract emits this plan as an event. **No trade happens inside the contract.** A human operator, a future execution bot, or an institutional partner would need to act on that plan in the real world or on a separate trading system.

During a global emergency pause, the protocol blocks new allocation updates and new rebalance plan generation. Read-only views still work so monitors can see what the targets are.

**The seven percent safety rule**

The risk engine tracks a **running peak** price for each asset sleeve — the highest mark observed while that sleeve is active. If the current price falls **more than seven percent** below that peak, the sleeve is considered to have breached the drawdown threshold.

On testnet, when that breach is confirmed, the rules engine moves the sleeve into a **safety exit** state. In the product design, that corresponds to shifting that sleeve’s economic exposure toward cash safety (for example USDC-style assets) until conditions improve. On-chain, this is a **state change and a signal**, not an automatic transfer of someone’s bank money or exchange balance.

The seven percent figure is consistent across the project: seven hundred basis points in the smart contract, seven percent in the website mandate configuration, and seven percent in the long historical backtest script.

**Recovery — when a sleeve may return**

After a safety exit, the sleeve enters recovery monitoring. Recovery is not instant. The design requires evidence that conditions have improved — including price behaviour relative to moving averages and volatility limits — and a **seven-day confirmation period** coordinated by the recovery module before the sleeve may return to active status and reset its peak tracking.

Again, this is rule logic on testnet. It does not by itself move assets at a brokerage or bank.

**Fees in the simulation versus on-chain**

The website’s historical backtest applies small **modelled frictions** when safety exits and mandate resets occur — roughly zero point eight percent on a safety exit and zero point five percent on a reset. These represent assumed real-world trading and operational cost in a simulation. They are **not** charged automatically by the Sepolia smart contracts today. If we describe the backtest to investors or regulators, we must say clearly that those frictions exist in the **model**, not as on-chain revenue to Goldbit.

**How to describe this to someone in one conversation**

“We have a documented mandate: twenty-five twenty-five twenty-five fifteen ten. If one sleeve drops more than seven percent from its recent high, the rules say move that sleeve to cash safety until recovery is confirmed. The chain can record those states and compute rebalance instructions; it does not yet execute trades or hold the underlying assets.”

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Next: Part 3 — Emergency Controls, Treasury Routing, and Governance*
