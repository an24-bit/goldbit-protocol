# Part 3 — Emergency Controls, Treasury Routing, and Governance

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 3 of 6  
**Date:** 17 June 2026  

---

Dear Reader,

Goldbit has three different ideas people often confuse under the word “emergency.” This letter separates them and then explains governance.

**First: global emergency pause**

The Emergency Controller is a protocol-wide switch. In normal operation the system is in a “normal” state. The founder (as contract owner) can activate a pause, which moves the system to “paused,” and then into an “incident review” state before operations resume.

When the protocol is paused, sensitive writes are blocked across operational modules: allocation changes, rebalance plan generation, treasury distributions, most governance mutations, and reward claims. The point is to stop automated or administrative actions during an incident until someone reviews what happened.

This is not a transfer of user funds. It is a **circuit breaker** on protocol operations.

**Second: sleeve-level safety exit (the seven percent rule)**

As described in Part 2, when an individual asset sleeve breaches its drawdown floor, the rules engine records a safety exit for that sleeve. That is a **risk rule firing**, not the same as the global pause. A sleeve can be in safety exit while the protocol is otherwise normal, subject to how operators and future execution layers respond.

**Third: the treasury “emergency wallet”**

The Treasury Manager holds **protocol revenue** — for example ETH or ERC-20 tokens that have been sent to the treasury contract as fees. When someone calls the distribute function (and the protocol is not globally paused), the full balance is split across five wallets: operations forty percent, development twenty-five percent, **emergency fifteen percent**, insurance ten percent, growth ten percent.

The “emergency wallet” is simply the address that receives fifteen percent of **protocol fee income**. It is a budgeting line for operational resilience, not a mechanism that automatically rescues retail investors when markets fall. No user deposit enters this flow unless a future product design explicitly and legally does so outside today’s build.

**Governance in Phase 1**

Goldbit is not a DAO today. Governance on testnet works as follows:

The founder creates a proposal with a title and description. The founder approves the proposal and attaches a list of allowed technical actions (for example: change an oracle feed, update allocation weights, change a treasury wallet address, register a rewards participant). A forty-eight-hour timelock must pass. The founder then executes the proposal, and a separate executor contract performs only **pre-approved action types** on allowlisted modules.

This is founder-controlled administration with a time delay and an action whitelist — not community voting. Marketing must not imply decentralised governance while Phase 1 is in force.

**What governance cannot do today**

Governance cannot move a user’s external exchange balance. It cannot mint more GBIT after deployment. It cannot bypass the emergency pause while paused (except cancelling a pending proposal). It does not replace UK corporate law, FCA permissions, or counsel review of financial promotions.

**Operational honesty for FCA and investors**

When asked “who controls Goldbit,” the accurate answer is: the founder through administrative keys on testnet, with documented intent to introduce stronger custody and multisig arrangements in later phases after audit and legal review. When asked “what happens in an emergency,” distinguish global pause, per-sleeve safety exit, and treasury fee routing.

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Next: Part 4 — Web3 Architecture, Tokens, and Custody*
