# Treasury Wallet Setup — Sepolia

**Consumed by:** `scripts/deploy/deploy-sepolia-v2.js` → `TreasuryManagerV2` constructor  
**On-chain split:** Fixed BPS — cannot change without governance proposal post-migration

---

## Environment Variables

All five are **required** before `npm run deploy:sepolia-v2`. The deploy script reads these exact names:

| Env variable | Constructor parameter | BPS share | % |
|--------------|----------------------|-----------|---|
| `TREASURY_OPS_WALLET` | `initialOperationsWallet` | 4,000 | 40% |
| `TREASURY_DEV_WALLET` | `initialDevelopmentWallet` | 2,500 | 25% |
| `TREASURY_EMERGENCY_WALLET` | `initialEmergencyWallet` | 1,500 | 15% |
| `TREASURY_INSURANCE_WALLET` | `initialInsuranceWallet` | 1,000 | 10% |
| `TREASURY_GROWTH_WALLET` | `initialGrowthWallet` | 1,000 | 10% |

```bash
TREASURY_OPS_WALLET=0x...
TREASURY_DEV_WALLET=0x...
TREASURY_EMERGENCY_WALLET=0x...
TREASURY_INSURANCE_WALLET=0x...
TREASURY_GROWTH_WALLET=0x...
```

> **Note:** There is no `TREASURY_DEVELOPMENT_WALLET` — use `TREASURY_DEV_WALLET`.

---

## Purpose of Each Wallet

### `TREASURY_OPS_WALLET` — Operations (40%)

| Aspect | Detail |
|--------|--------|
| **Purpose** | Day-to-day protocol operations — infrastructure, monitoring, keeper costs, Sepolia/mainnet ops |
| **Receives** | Largest share of `TreasuryManagerV2.distributeFees()` |
| **Recommended holder** | Operations multisig or institutional ops wallet |
| **Must not be** | Deployer hot wallet |

### `TREASURY_DEV_WALLET` — Development (25%)

| Aspect | Detail |
|--------|--------|
| **Purpose** | Engineering, audits, tooling, testnet incentives, contractor payments |
| **Receives** | Second-largest protocol revenue share |
| **Recommended holder** | Engineering treasury Safe or dedicated dev fund wallet |

### `TREASURY_EMERGENCY_WALLET` — Emergency (15%)

| Aspect | Detail |
|--------|--------|
| **Purpose** | Incident response fund — unplanned security events, emergency patches, guardian ops costs |
| **Receives** | Reserved slice for crisis spending |
| **Recommended holder** | Separate from Guardian Safe; cold or restricted multisig |
| **Relation to Guardian** | Guardian Safe controls **pause**; this wallet holds **funds** for remediation |

### `TREASURY_INSURANCE_WALLET` — Insurance (10%)

| Aspect | Detail |
|--------|--------|
| **Purpose** | Risk reserves — insurance premiums, protocol reserve top-ups, loss mitigation |
| **Receives** | Fixed insurance allocation |
| **Recommended holder** | Reserve multisig with restricted disbursement policy |

### `TREASURY_GROWTH_WALLET` — Growth (10%)

| Aspect | Detail |
|--------|--------|
| **Purpose** | Marketing, partnerships, ecosystem grants, user acquisition |
| **Receives** | Growth allocation + any rounding remainder from distribution |
| **Recommended holder** | Growth committee wallet or Safe |

---

## Setup Checklist

| # | Task | Done |
|---|------|------|
| 1 | Create or designate 5 distinct Sepolia addresses | ☐ |
| 2 | Confirm no wallet equals `PRIVATE_KEY` deployer address | ☐ |
| 3 | Confirm all five addresses are unique | ☐ |
| 4 | Record addresses in `.env` using exact variable names above | ☐ |
| 5 | Verify addresses on Sepolia Etherscan (EOA or contract) | ☐ |
| 6 | Document wallet holders offline (who controls each) | ☐ |
| 7 | Post-deploy: compare `TreasuryManagerV2` getters to `.env` | ☐ |

### Post-deploy verification

```bash
# After deploy — read from manifest or chain
cast call $TREASURY_MANAGER "operationsWallet()(address)" --rpc-url $SEPOLIA_RPC_URL
cast call $TREASURY_MANAGER "developmentWallet()(address)" --rpc-url $SEPOLIA_RPC_URL
cast call $TREASURY_MANAGER "emergencyWallet()(address)" --rpc-url $SEPOLIA_RPC_URL
cast call $TREASURY_MANAGER "insuranceWallet()(address)" --rpc-url $SEPOLIA_RPC_URL
cast call $TREASURY_MANAGER "growthWallet()(address)" --rpc-url $SEPOLIA_RPC_URL
```

Compare each to corresponding `TREASURY_*_WALLET` in `.env`.

---

## Changing Wallets After Deploy

| Phase | Method |
|-------|--------|
| Pre-migration (deployer owns TreasuryManager) | Deployer calls `set*Wallet` directly |
| Post-migration | Governance proposal → `TREASURY_SET_WALLET_V1` via executor |

Plan wallet addresses carefully before first deploy.

---

## Related Documents

- `deployments/sepolia-v2/env.template`
- `docs/configuration/DEPLOYER_SETUP.md`
- `contracts/TreasuryManagerV2.sol`
