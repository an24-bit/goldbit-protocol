# Goldbit Ltd — GBIT Token Classification Briefing (for External Counsel)

**TEMPLATE FOR LEGAL COUNSEL REVIEW**  
**Not legal advice · Not a classification opinion · Not an offer or prospectus**

| Field | Value |
|-------|-------|
| **Company** | Goldbit Ltd · Companies House **17298438** |
| **Document type** | Factual briefing + counsel questionnaire |
| **Version** | 0.1 |
| **Date** | 11 July 2026 |
| **Prepared by** | Ali Niazi Ghadim, Founder (technical / business facts) |
| **Prepared for** | External UK crypto / financial services counsel |
| **Network (current)** | Ethereum **Sepolia testnet only** |
| **Mainnet** | **Not deployed** |
| **Public GBIT sale** | **Not active** (per company materials) |

---

## Counsel instructions (read first)

1. This document summarises **technical and operational facts** as understood by the founder.  
2. It does **not** conclude that GBIT is, or is not:

   - a security  
   - a utility token  
   - regulated  
   - unregulated  
   - an e-money token, asset-referenced token, or any other statutory category  

3. **All classification, perimeter, and promotions conclusions are reserved exclusively for counsel.**  
4. Please treat bracketed **[COUNSEL TO COMPLETE]** sections as your working area.  
5. Facts may need verification against live Sepolia bytecode, git tag, and Companies House filings.

---

## 1. Executive factual summary (non-conclusive)

Goldbit Ltd is building a rules-based multi-asset protocol. **GBIT** is an ERC-20 token deployed as part of that stack on **Sepolia**. The company states that it does **not** hold customer funds and that UK retail customers are **not** live.

**No legal characterisation of GBIT is asserted in this section.**

---

## 2. GBIT token description (factual)

| Topic | Factual statement | Source / note |
|-------|-------------------|---------------|
| Name / symbol | “Goldbit” / **GBIT** | `contracts/GoldbitToken.sol` |
| Standard | ERC-20 (+ burnable extension) | OpenZeppelin `ERC20`, `ERC20Burnable` |
| Decimals | 18 (ERC-20 default) | Contract |
| Network today | Sepolia (chain ID 11155111) | Deployment manifests |
| Sepolia token address (as documented) | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` | Landing / PASS materials — **verify on Etherscan** |
| Asset backing | Company materials state GBIT is **not** a claim on physical gold or custodied reserves today | One Page Truth / PASS pack |
| Custody of user GBIT | Users expected to self-custody; Goldbit Ltd states it does not hold user tokens for customers | Company materials |
| Current holders / distribution | Full supply minted to deployer at construction; subsequent operational transfers per custody plan (operator policy) | Token + custody docs |

### 2.1 Product context (for counsel — still non-conclusive)

| Context | Factual note |
|---------|--------------|
| Protocol role | GBIT appears as the protocol’s ERC-20; fee/reward designs may reference GBIT |
| Equity separation | Company fundraising described as **Goldbit Ltd shares**, stated as separate from GBIT |
| Three Doors model | Business docs distinguish equity / future client units / GBIT grants — **legal effect TBD by counsel** |

**[COUNSEL TO COMPLETE — characterisation of product context]**  
_…

---

## 3. Supply mechanics (factual)

| Mechanic | Factual statement |
|----------|-------------------|
| Maximum supply | **10,000,000 GBIT** (`MAX_SUPPLY = 10_000_000 * 10**18`) |
| Cap enforcement | Constant in contract; entire cap minted in constructor |
| Inflation / ongoing mint | **No** `mint` function after deployment |
| Deflation | Possible via **burn** (`ERC20Burnable`) by token holders burning their balance |
| On-chain allocation buckets | Documented (e.g. reserve / ecosystem / other) as **operational / custody policy** — not enforced by `GoldbitToken` bytecode |
| Circulating supply (mainnet) | N/A — mainnet not deployed |
| Circulating supply (Sepolia) | Depends on deployer transfers and burns — **counsel/ops to verify on-chain** |

**[COUNSEL TO COMPLETE — supply / scarcity observations for regulatory analysis]**  
_…

---

## 4. Minting mechanics (factual)

| Topic | Factual statement |
|-------|-------------------|
| When minted | **Once**, in the token **constructor**, to `msg.sender` (deployer) |
| Who can mint later | **Nobody** — no public or owner mint path in `GoldbitToken` |
| Premine / initial allocation | 100% of max supply to deployer at deploy time |
| Post-deploy distribution | Off-contract transfers / planned vesting factory for grants (Door C infrastructure exists; grants may be zero on Sepolia) |

```solidity
// Illustrative — see contracts/GoldbitToken.sol
constructor() ERC20("Goldbit", "GBIT") {
    _mint(msg.sender, MAX_SUPPLY);
}
```

**[COUNSEL TO COMPLETE — minting / distribution analysis]**  
_…

---

## 5. Governance functionality (factual)

| Topic | Factual statement |
|-------|-------------------|
| Token voting | **No** community GBIT-weighted voting in Phase 1 GovernanceV2 |
| Who governs | **Founder / owner-controlled** proposal lifecycle |
| Lifecycle | PROPOSED → APPROVED → timelock → EXECUTED |
| Timelock | Default **48 hours** (configurable by owner per contract) |
| What governance changes | Protocol **configuration** via allowlisted executor actions (e.g. feeds, allocation params, treasury wallets) — not day-to-day 7% rule discretionary trading |
| GBIT required to propose? | **No** (owner-gated, not token-gated) |
| DAO | Materials state Phase 1 is **not** a decentralised DAO |

**[COUNSEL TO COMPLETE — governance rights / “investment contract” factors / FSMA analysis as applicable]**  
_…

---

## 6. Reward functionality (factual)

| Topic | Factual statement |
|-------|-------------------|
| Module | `RewardsManagerV2` (loyalty rewards) |
| Reward asset | Configured ERC-20 (intended **GBIT** on Sepolia stack) |
| Funding | Rewards paid from **pre-funded** token balance on the rewards contract (claim-from-pool); not infinite mint |
| Who registers participants | **Owner only** |
| Claims | Registered participants may claim per contract rules when funded and within windows |
| Relationship to staking | Staking / governance rewards / referrals described in tokenomics audit as **not fully implemented** (reserved / partial) — verify current code |
| Accrual marketing | Public materials must not overstate live reward programmes; Sepolia funding of rewards pool may be **zero** |

**[COUNSEL TO COMPLETE — rewards as expectation of profit / promotions / scheme analysis]**  
_…

---

## 7. Transferability considerations (factual)

| Topic | Factual statement |
|-------|-------------------|
| ERC-20 transfers | Standard transferable ERC-20 (subject to holder action and any future wrapper restrictions — none in `GoldbitToken` itself) |
| Transfer restrictions in token code | **No** built-in whitelist/blacklist/pause on `GoldbitToken` (pause may exist at protocol emergency layer for other modules — confirm scope) |
| Intended secondary market | Company materials refer to users buying/selling on **third-party** venues; Goldbit not intermediating those trades today |
| UK retail offer | Company states no active public token sale to UK retail |
| Lockups / vesting | VestingFactory exists for **grants** (Door C); loyalty reward windows in RewardsManagerV2; allocation vesting largely **operational** unless contracts funded |

**Questions for counsel (non-exhaustive):**

- Transferability vs financial promotions of cryptoassets  
- Whether any lockup / grant programme changes analysis  
- Cross-border offer / marketing risk  

**[COUNSEL TO COMPLETE — transferability / marketability analysis]**  
_…

---

## 8. Related protocol facts (context only)

| Module | Role (factual) | Holds user funds? |
|--------|----------------|-------------------|
| RulesEngineV2 | Drawdown / safety state signals | No |
| AllocationEngineV2 | Planning weights / deltas | No |
| TreasuryManagerV2 | Protocol fee routing to company wallets | Company fee path — **not customer custody** per design docs |
| EmergencyController | Global pause states | N/A |
| AssetVault | Not live on Sepolia as customer vault | N/A |

These facts are provided so counsel can see **what GBIT is attached to**. They are **not** a conclusion that the token is “utility,” “security,” or otherwise.

**[COUNSEL TO COMPLETE — protocol nexus analysis]**  
_…

---

## 9. Jurisdiction review placeholders

Counsel to complete for each relevant jurisdiction / regime.

### 9.1 United Kingdom

| Topic | Counsel notes |
|-------|---------------|
| FSMA / RAO perimeter (legacy / traditional) | **[COUNSEL TO COMPLETE]** |
| Cryptoasset regulated activities (new FSMA crypto regime / gateway) | **[COUNSEL TO COMPLETE]** |
| Financial promotions (cryptoassets / investments) | **[COUNSEL TO COMPLETE]** |
| MLR / crypto registration interaction | **[COUNSEL TO COMPLETE]** |
| Issuing / arranging / dealing / safeguarding analysis re GBIT | **[COUNSEL TO COMPLETE]** |
| PASS / gateway timing implications | **[COUNSEL TO COMPLETE]** |

### 9.2 European Union / EEA (if relevant)

| Topic | Counsel notes |
|-------|---------------|
| MiCA categorisation (if any) | **[COUNSEL TO COMPLETE]** — do not assume |
| Cross-border offer restrictions | **[COUNSEL TO COMPLETE]** |

### 9.3 United States (if relevant)

| Topic | Counsel notes |
|-------|---------------|
| Securities law analysis | **[COUNSEL TO COMPLETE]** — do not assume |
| Other federal / state regimes | **[COUNSEL TO COMPLETE]** |

### 9.4 Other

| Jurisdiction | Counsel notes |
|--------------|---------------|
| **[TBD]** | **[COUNSEL TO COMPLETE]** |

---

## 10. Documents / artefacts to attach for counsel

| Item | Location / action |
|------|-------------------|
| `GoldbitToken.sol` | `contracts/GoldbitToken.sol` |
| `RewardsManagerV2.sol` | `contracts/RewardsManagerV2.sol` |
| `GovernanceV2.sol` / `GovernanceExecutorV2.sol` | `contracts/` |
| Tokenomics implementation audit | `TOKENOMICS_IMPLEMENTATION_AUDIT.md` |
| Custody plan | `docs/governance/TOKEN_CUSTODY_PLAN.md` |
| One Page Truth / PASS architectural summary | Goldbit-Documents |
| Sepolia Etherscan token page | Verify address above |
| Any marketing / whitepaper / deck mentioning GBIT | Provide current versions |

---

## 11. Founder certifications (factual diligence)

The founder confirms to counsel that, to the best of their knowledge at the date above:

- [ ] Sepolia is the only public deployment network for the current GBIT contract cited  
- [ ] No mainnet GBIT is deployed by Goldbit Ltd  
- [ ] No active public UK retail GBIT sale is being operated by Goldbit Ltd  
- [ ] Materials claiming FCA authorisation are **not** used  
- [ ] Counsel will be told promptly if any of the above changes  

Signature / date: _______________________________

---

## 12. Counsel opinion section (RESERVED)

**Do not pre-fill. Counsel only.**

### 12.1 Issues considered

**[COUNSEL TO COMPLETE]**

### 12.2 Assumptions and reliance

**[COUNSEL TO COMPLETE]**

### 12.3 Analysis

**[COUNSEL TO COMPLETE]**  
_(No predetermined outcome. Counsel may conclude any legally supportable position, including that further facts are required.)_

### 12.4 Conclusions and recommendations

**[COUNSEL TO COMPLETE]**  
_Explicitly state conclusions on classification / perimeter / promotions **only here**._

### 12.5 Recommended next steps for Goldbit Ltd

**[COUNSEL TO COMPLETE]**  
_(e.g. further fact-finding, structuring tweaks, marketing restrictions, engagement letters)_

---

## 13. Document control

| Version | Date | Author | Change |
|---------|------|--------|--------|
| 0.1 | 11 July 2026 | Founder (facts) | Initial counsel briefing template |

**Classification status:** **None issued.** Pending external counsel.
