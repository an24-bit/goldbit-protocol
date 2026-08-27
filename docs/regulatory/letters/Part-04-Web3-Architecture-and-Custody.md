# Part 4 — Web3 Architecture, Tokens, and Custody

**Document:** Goldbit Operational Logic — Letter Series  
**Part:** 4 of 6  
**Date:** 17 June 2026  

---

Dear Reader,

This letter explains how Web3 fits into Goldbit — what is on the blockchain, what talks to what, and where custody actually lives (and does not).

**The network**

Goldbit V2 is deployed on **Ethereum Sepolia testnet** for engineering validation. The deployer address controls the administrative functions. Contract addresses are recorded in the project manifest at `deployments/sepolia-v2/addresses.json`. Mainnet deployment has not taken place.

**The token — GBIT**

GoldbitToken is a standard ERC-20 with a hard cap of ten million tokens. The entire cap is minted once in the constructor to the deployer. There is no function to mint more later. Tokens can be burned, which only reduces supply.

GBIT is a project token. It is **not** a receipt for gold in a vault. It is **not** a share in a regulated fund. Allocation buckets described in project materials (five hundred thousand presale, six million treasury reserve, three point five million other uses) are **documented policy**; they are not enforced as on-chain vesting schedules in the current testnet deployment.

**Oracle layer**

OracleManager reads external price feeds — Chainlink and Pyth on testnet — with failover logic if a primary feed fails or goes stale. Prices feed the rules engine’s drawdown checks and recovery assessments. Oracle failure modes are part of the validation work; mainnet feed quality and metals coverage remain operational tasks.

**Rules and recovery**

RulesEngineV2 maintains per-sleeve state: active, safety exit, or recovery monitor. It stores high-water marks and timestamps. RecoveryCoordinatorV2 validates recovery assessments and enforces the seven-day confirmation window before a sleeve may return to active.

**Allocation**

AllocationEngineV2 stores target weights and generates rebalance plans. It does not custody ERC-20 representations of gold or bonds.

**Treasury**

TreasuryManagerV2 routes balances that sit **inside the treasury contract**. Nothing forces user wallets to send funds there. Revenue must arrive by explicit transfer.

**Rewards**

RewardsManagerV2 implements a loyalty model: registered participants accrue rewards against an accrual basis up to documented caps, and claim GBIT from tokens that the owner has funded into the rewards contract. This is not on-chain validator staking and should not be described as regulated staking income without legal review.

**Governance stack**

GovernanceV2 plus GovernanceExecutorV2 implement proposal, timelock, and allowlisted execution as described in Part 3.

**Emergency**

EmergencyController gates whether operational modules accept state-changing calls.

**What Web3 does not do in this build**

There is no user-facing wallet connection required for the protocol to exist. There is no deposit function for “invest in the basket.” There is no automated market maker pool managed by these contracts as a live product. There is no bridge to fiat.

**Custody — the direct answer**

If the question is “does Goldbit hold people’s assets,” the answer for today’s testnet is **no**:

- User GBP in a bank: **not held** by Goldbit contracts.  
- User BTC on an exchange: **not held** by Goldbit contracts.  
- Portfolio assets backing a mandate: **not held** on-chain in the current Sepolia stack.  
- GBIT tokens: held like any ERC-20 — mostly on the deployer address on testnet.  
- Protocol fees in treasury: only if someone sends assets to the treasury contract.

Any future design that **does** take client money or crypto for investment would require separate legal classification, custody arrangements, safeguarding rules, and almost certainly FCA authorisation if offered to UK consumers. That is a future gate, not today’s state.

**Key contract names for your records**

GoldbitToken · EmergencyController · OracleManagerV2 · RulesEngineV2 · RecoveryCoordinatorV2 · AllocationEngineV2 · TreasuryManagerV2 · RewardsManagerV2 · GovernanceV2 · GovernanceExecutorV2.

Yours sincerely,

**Ali Niazi**  
Founder, Goldbit

---

*Next: Part 5 — Website, Backtest, and On-Chain Logic*
