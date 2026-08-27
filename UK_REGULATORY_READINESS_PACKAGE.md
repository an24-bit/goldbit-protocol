# UK Regulatory Readiness Package — Goldbit Protocol

**Version:** 1.2  
**Date:** 17 June 2026  
**Type:** UK regulatory technical readiness document  
**Status:** Engineering validation complete on Sepolia testnet (June 2026); not a legal filing  
**Jurisdiction:** United Kingdom  
**Disclaimer:** Does not constitute legal advice, a regulatory application, or FCA approval.

---

## Document purpose

This package is a **UK-focused regulatory readiness summary** for counsel, FCA PASS / gateway preparation, and investor due diligence.

Legal and compliance counsel must complete any formal regulatory submission.

**Plain English:** This document describes technical readiness on Sepolia testnet. Internal engineering labels (historically numbered “STEP” in the repository) are **not used here** — they are developer notes only and are **not** the FCA Pre-Application Support Service (PASS).

---

## UK programme context

| Programme | Relevance to Goldbit today |
|-----------|---------------------------|
| **FCA Innovation Pathways / Regulatory Sandbox (crypto)** | **Not available** for new cryptoasset applications — FCA confirmed (see `05-FCA-Response-Log.md`) |
| **FCA PASS (Pre-Application Support Service)** | **Active route** — request via Connect; meetings from July 2026 |
| **FSMA cryptoasset authorisation gateway** | **Target route** — application window 30 September 2026 – 28 February 2027; regime live 25 October 2027 |

Goldbit has **not** applied to PASS, the authorisation gateway, or any other FCA programme. No regulatory approval is claimed or implied.

---

## 1. Applicant Profile (Technical)

| Field | Value |
|-------|-------|
| Project | Goldbit — modular on-chain protocol (GBIT ERC-20) |
| Development stage | Testnet (Sepolia); engineering validation complete |
| Mainnet | Not deployed |
| Public token sale | Not active |
| Smart-contract audit | Prepared internally; **external audit not completed** |
| Engineering baseline | STEP 53 (internal milestone — latest testnet alignment) |

### What Goldbit is (technical)

Goldbit V2 is a **fixed-supply token protocol** with:

- Oracle-driven drawdown and recovery rules for asset sleeves
- Treasury fee routing to five designated wallets
- Founder-controlled governance with 48-hour timelock and allowlisted executor
- Global emergency pause across operational modules
- Loyalty rewards (claim-from-pool model)

Goldbit V2 is **not** a complete asset-management execution system. Portfolio rebalance **planning** exists; trade execution, `AssetVault`, and DAO voting do not.

---

## 2. Regulatory Scope Considerations (Factual)

The following areas require formal legal classification. This section records **engineering facts** relevant to that classification.

| Topic | Engineering fact | Regulatory implication (for counsel) |
|-------|------------------|-----------------------------------|
| GBIT token | Fixed 10M ERC-20; no mint function; burnable | Cryptoasset classification under UK regime |
| Protocol admin | Single deployer EOA owns all modules + ~100% GBIT | Centralised control — not decentralised finance |
| User funds | No on-chain custody of user fiat; treasury receives protocol fees | Custody / safeguarding analysis required if fiat rails added |
| Rewards | Loyalty claims from pre-funded pool; not staking yield | May differ from regulated lending/deposit products |
| Oracles | External price feeds (Chainlink, Pyth) | Third-party data dependency disclosure |
| Governance | Founder proposals; inactive Gnosis Safes on testnet | Marketing must not imply active DAO governance |

**UK FCA context:** Firms conducting cryptoasset activities requiring registration under the Money Laundering Regulations (MLRs) or **preparing for potential FSMA authorisation if counsel confirms in-scope activities at UK launch** must demonstrate consumer protection, operational resilience, and clear disclosures. Goldbit's current Phase 1 centralisation model increases **conduct and disclosure** obligations if presented to UK consumers.

---

## 3. Protocol scope (testnet — not a sandbox application)

### Problem area (technical)

Institutional-style portfolio risk rules (drawdown limits, recovery monitoring, oracle failover) implemented as **transparent on-chain logic** rather than opaque operational policy.

### What we validated on testnet

- Protocol behaviour under stress scenarios
- Oracle failover and emergency pause procedures
- Centralisation and tokenomics disclosures
- Operational runbooks for incident response

### What is out of scope today

- Mainnet launch
- Retail token distribution
- On-chain allocation bucket enforcement
- Fiat on/off-ramp integration
- AssetVault / rebalance execution
- External smart-contract audit (planned, not completed)

Goldbit is **not** applying to the FCA Regulatory Sandbox or Innovation Pathways for crypto. Validation is internal engineering evidence on Sepolia testnet only.

### Validation boundaries (current)

1. **Sepolia testnet only** until external audit complete.
2. **No public fundraising** linked to testnet contracts.
3. **Explicit Phase 1 disclosure:** founder control, Option A+ tokenomics (supply cap on-chain; buckets off-chain).
4. **No UK retail consumer pilot** — no live consumer test active today.

---

## 4. Design rationale (illustrative — not a product promise)

Transparent on-chain risk rules may offer participants a different form of visibility than discretionary portfolio management, where rule application is typically described in policy documents rather than expressed as verifiable logic.

| Aspect | Factual distinction |
|--------|---------------------|
| **Rule visibility** | Drawdown thresholds, recovery monitoring, oracle failover, and emergency pause conditions are encoded in smart contracts and subject to independent review — not solely dependent on manager discretion |
| **Behavioural consistency** | Pre-defined rules may reduce reliance on ad hoc decision-making during stress events; the protocol applies the same conditions when triggers are met |
| **Validation evidence** | Sepolia protocol checks passed (June 2026); **312 automated tests** passing; recovery rule aligned with public backtest |
| **Simulation and testing** | Validation scripts exercise lifecycle transitions, failover, and emergency pause under controlled conditions — supporting transparency of intended operation before any mainnet activity |

These points describe **potential** benefits of the design approach. They do not guarantee outcomes, returns, or consumer protection in a live market. Testnet validation does not prove mainnet safety. No retail consumer test is active today.

---

## 5. Financial Inclusion & Accessibility

Goldbit's **design objective** — not a current product offering or regulatory commitment — is to explore whether a rules-based digital asset framework could eventually offer broader access to diversified exposure without requiring each participant to independently construct and manage multiple asset sleeves.

| Objective (design intent) | Current reality |
|---------------------------|-----------------|
| Access to a diversified digital asset **framework** through fractional participation (GBIT) | Protocol does not custody or hold underlying portfolio assets on-chain |
| Reduced need for users to build multiple exposures independently | Rebalance **execution** is not deployed; allocation engine emits planning targets only |
| Structured, rules-based participation model | Phase 1 founder control; not decentralised; no public mainnet product |

This section states a **future design objective only**. It is not a guarantee of access, affordability, regulatory approval, or product availability. Underlying assets are **not** held by the protocol contracts today. Any future consumer offering would require legal classification, disclosure, and FCA counsel review.

---

## 6. Founder Background & Project Origin

Goldbit was conceived by **Ali Niazi** after years of observing limitations in traditional investment products and the high volatility of cryptocurrency markets. The project objective is to explore transparent, rules-based diversification and risk governance through on-chain logic — not to replicate opaque discretionary management or promise guaranteed returns.

---

## 7. Technical Evidence Summary

### Validation record (STEP 47–53)

| Step | Result | Date |
|------|--------|------|
| STEP 47 — Protocol validation | Passed (warnings) | 6 June 2026 |
| STEP 48 — End-to-end validation | Passed | 6 June 2026 |
| STEP 49 — Pre-audit readiness | Passed (warnings) | 6 June 2026 |
| STEP 50/51 — Audit package prep | Complete | 6 June 2026 |
| STEP 52 — Protocol hardening | Passed | 6 June 2026 |
| STEP 48 — End-to-end validation | Passed (all categories) | 19 June 2026 |
| Full Sepolia redeploy (recovery aligned) | Complete | 19 June 2026 |

### Testnet deployment (active — 19 June 2026)

| Contract | Sepolia address |
|----------|-----------------|
| GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |
| EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` |
| AllocationEngineV2 | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` |
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| RewardsManagerV2 | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` |
| GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` |
| GovernanceExecutorV2 | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` |

Manifest: `deployments/sepolia-v2/addresses.json`

### Test and coverage

| Metric | Value |
|--------|-------|
| Unit/integration tests | **312 passing** |
| Repository statement coverage | ~81% (post-STEP 52) |
| Live Sepolia probes | Emergency, rules, treasury, rewards, governance (STEP 47–48 PASS) |
| Time-gated flows | 48h governance timelock — local `TimeWarpProtocol.test.js`; hurdle-based recovery validated on Sepolia |

---

## 8. Risk Register (Regulatory-Relevant)

| ID | Risk | Severity | Current mitigation | Residual |
|----|------|----------|-------------------|----------|
| R-01 | Single-key admin control of token + modules | Critical | Documented Phase 1 model | Key-person and insider risk |
| R-02 | Allocation buckets not on-chain enforced | High | `TOKENOMICS_IMPLEMENTATION_AUDIT.md`, Option A+ disclosure | Investor/trust gap |
| R-03 | No completed external audit | High | Audit package ready | Unknown vulnerabilities |
| R-04 | Software wallet deployer key | High | Documented; PM-01 pre-mainnet | Theft / loss of keys |
| R-05 | Oracle failure / staleness | Medium | Dual-oracle failover validated | Testnet feed quality differs from mainnet |
| R-06 | Emergency pause abuse | Medium | Spec v1.0 gating; owner is deployer | Centralisation trust |
| R-07 | Inactive Safes vs governance claims | Medium | LEGACY banners in docs | Misrepresentation if marketed as DAO |
| R-08 | No production monitoring | Medium | Runbooks exist; automation absent | Delayed incident detection |
| R-09 | Etherscan unverified contracts | Low–Medium | Verify scripts ready | Transparency gap |
| R-10 | Smart-contract immutability | Medium | No upgrade path; redeploy only | Post-launch fix cost |

---

## 9. Consumer / Investor Protection Disclosures (Required)

Any FCA-facing or investor-facing material must state explicitly:

1. **GBIT total supply is capped at 10M on-chain.** Allocation splits (500K / 6M / 3.5M) are **not enforced by smart contracts** today.
2. **Deployer/founder controls** all administrative functions and holds substantially all GBIT on testnet.
3. **Protocol Safes are deployed but inactive** — not operational governance.
4. **No external audit report** has been published.
5. **Testnet validation does not guarantee mainnet safety.**
6. **Rebalance execution and AssetVault are not deployed** — allocation engine emits plans only.
7. **Rewards accrual caps** apply to balance updates (STEP 52); loyalty vesting windows apply to participants — this is not token-level vesting for investors.

---

## 10. Operational Readiness for FSMA Authorisation Preparation

| Control | Status |
|---------|--------|
| Emergency runbooks | Documented (`docs/runbooks/`) |
| Incident pause procedure | Validated Sepolia STEP 47/48 |
| Oracle refresh procedure | Manual Hermes refresh; documented |
| Key management policy | Not executed (software wallet) |
| Monitoring / alerting | Not implemented |
| Custody segregation | Not executed (STEP 46B.5 pending) |
| Legal entity / MLR registration | Outside engineering scope |

---

## 11. Pre-Authorisation Technical Roadmap (Proposed)

| Phase | Activity | Duration estimate |
|-------|----------|-------------------|
| 1 | External smart-contract audit + remediation | 6–12 weeks |
| 2 | Etherscan verification + monitoring MVP | 2–4 weeks |
| 3 | Hardware wallet + custody transfer execution | 2–3 weeks |
| 4 | PASS pre-application meeting + perimeter analysis with counsel | Jul–September 2026 |
| 5 | FSMA gateway application (if in scope) | Oct–Nov 2026 target |
| 6 | Legal classification + consumer disclosure review | Parallel |

**Exit criteria before any mainnet or UK consumer consideration:**

- Zero open Critical/High audit findings (or accepted with disclosure)
- Custody transfers executed or vesting contracts deployed
- Hardware wallet migration complete
- Published audit summary
- FCA/legal sign-off on consumer-facing materials
- FSMA authorisation obtained if counsel confirms regulated activities at UK launch

---

## 12. Supporting Document Index

| Document | Purpose |
|----------|---------|
| `FCA_SANDBOX_APPLICATION_PACKAGE.md` | Historical technical support document (not a sandbox application) |
| `GOLDBIT_EXECUTIVE_SUMMARY.md` | Investor overview |
| `AUDIT_ARCHITECTURE_PACKAGE.md` | System design |
| `AUDIT_THREAT_MODEL.md` | Attack surfaces |
| `AUDIT_TOKENOMICS_DISCLOSURE.md` | Token economics honesty |
| `TOKENOMICS_IMPLEMENTATION_AUDIT.md` | On-chain vs documented |
| `PRE_MAINNET_ACTION_REGISTER.md` | Launch gates |
| `MAINNET_GO_LIVE_CRITERIA.md` | Go-live prerequisites |

---

## 13. Submission Checklist (For Compliance Team)

| Item | Engineering status |
|------|-------------------|
| Technical architecture description | ✅ |
| Testnet deployment evidence | ✅ |
| Validation reports (STEP 47/48) | ✅ |
| Risk register | ✅ |
| Centralisation disclosure | ✅ |
| Tokenomics honesty disclosure | ✅ |
| Consumer benefit framing | ✅ |
| UK programme context documented (PASS / gateway) | ✅ |
| External audit report | ❌ Not completed |
| Legal entity / regulatory filing | ❌ Outside repo |
| Consumer-facing terms / risk warnings | ❌ Outside repo |
| MLR / cryptoasset registration status | ❌ Outside repo |

---

*UK regulatory readiness package. Factual technical documentation only. Not legal advice. Not FCA approval.*
