# Goldbit — The Canonical System (Single Source of Truth)

**Version:** 1.0 | **Date:** 7 July 2026
**This document overrides any other doc if they disagree.** If something in the repo
contradicts this page, this page is correct and the other thing is out of date.

---

## 1. What Goldbit is — in one sentence

Goldbit is a **rules-based risk system** on Ethereum that watches 5 asset sleeves and
applies fixed, automatic rules (a 7% safety rule and a recovery rule). **Goldbit does
not hold user or client money.**

That is the whole product. There is **one** system, not several.

---

## 2. The ONE system (the only things that are live)

These **10 contracts on Sepolia** ARE Goldbit. Nothing else is running.

| # | Contract | Job (plain English) |
|---|----------|---------------------|
| 1 | `OracleManagerV2` | Reads prices (the eyes) |
| 2 | `RulesEngineV2` | 7% drop → safety signal; recovery signal (the brain) |
| 3 | `RecoveryCoordinatorV2` | Checks price cleared the hurdle before re-entry |
| 4 | `AllocationEngineV2` | Holds the target mix 25/25/25/15/10 (the plan) |
| 5 | `EmergencyController` | Global pause switch |
| 6 | `TreasuryManagerV2` | Splits **protocol fees only** (not user money) |
| 7 | `GoldbitToken` | The GBIT token (fixed 10M supply) |
| 8 | `RewardsManagerV2` | Loyalty GBIT claims from a pre-funded pool |
| 9 | `GovernanceV2` | Admin changes with a 48h timelock |
| 10 | `GovernanceExecutorV2` | Runs allow-listed admin actions |

**Off-chain helper (not a contract):** `scripts/goldbit-keeper.js` — polls every 60s
and drives the brain. Read-only in dry-run; never holds money.

---

## 3. The 5 sleeves (what the rules watch)

| Sleeve | Assets | Has a 7% rule? |
|--------|--------|----------------|
| Gold | GOLD (XAU) | ✅ Yes |
| Metals | SILVER, PLATINUM | ✅ Yes |
| Crypto | BTC, ETH | ✅ Yes |
| Cash reserve | USDC | ❌ No — it's the safe place you move *toward* |
| Sovereign | Bonds (OUSG/bIB01) | ❌ No — allocation bucket only, no market price feed |

Target mix (fixed in code): **Gold 25% · Sovereign 25% · USDC 25% · Crypto 15% · Metals 10%**.

---

## 4. How the rules work (the only logic)

```
ACTIVE ──(price drops 7% from peak)──► SAFETY_EXIT ──► RECOVERY_MONITOR
   ▲                                                          │
   └──────────(price clears the hurdle again)◄───────────────┘
```

- **7% rule:** if a sleeve falls 7% below its peak, the rule signals "move to safety".
- **Recovery rule:** when price climbs back above the hurdle, the rule signals "go back".
- These are **signals only.** The contracts decide; they do **not** move money.

---

## 5. How people get their money back (cash-out)

**Goldbit never holds the money, so there is nothing to "withdraw" from Goldbit.**

- A user holds **GBIT in their own wallet**.
- To get cash, they **sell GBIT on a third-party market** (wallet to wallet).
- The buyer pays them. Goldbit is not in the middle and receives only any coded fee.

This is instant, any-time, and requires **no custody** and **no new code**. It matches
the FCA letter exactly.

**Equity investors** (people who bought shares in Goldbit Ltd) exit the normal private-
company way (secondary sale, buyback, acquisition) — never through GBIT or the protocol.

---

## 6. What Goldbit is NOT (so it never gets confused again)

- ❌ Not a custodian — does not hold user fiat or crypto
- ❌ Not an exchange
- ❌ Not a discretionary fund manager
- ❌ Does not move client money automatically on-chain
- ❌ Not five systems — it is ONE system (Section 2)

---

## 7. Leftovers in the repo that are NOT the live system

These exist as old versions, prototypes, or future sketches. **None are deployed or
running.** They are not a second product.

| Item | What it really is |
|------|-------------------|
| `AssetVault.sol` | Old blueprint. Non-custodial, state-only, **never deployed** |
| `RulesEngine.sol`, `AllocationEngine.sol`, etc. (V1) | Superseded by the V2 versions above |
| `RedemptionManagerV1`, `ClientPoolLedgerStub` | Prototype stubs for a **possible future** pooled model — **not on Sepolia** |
| Landing-page backtest chart / NAV widget | **Simulations** that illustrate the rules — they do not run the contracts |
| `docs/regulatory/EXECUTION_AND_CUSTODY_MODEL.md` | **Future** design note (Route B) — not code, not live |

---

## 8. Status today (honest)

- ✅ Live on **Sepolia testnet** — the 10 contracts above
- ✅ **312 automated tests** passing
- ✅ Keeper dry-run clean across all 5 sleeves
- ❌ **No mainnet**, no external audit, no UK customers, no user money
- ✅ Fully consistent with the FCA PASS letter sent 7 July 2026

---

*One system. One version. One logic. Non-custodial. This page is the source of truth.*
