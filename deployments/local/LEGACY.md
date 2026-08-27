# Legacy V1 local deployment

This directory holds **V1** contract addresses from `scripts/deploy/deploy-local.js`.

| Item | Value |
|------|-------|
| Script | `npm run deploy:local` |
| Manifest | `addresses.json` |
| Status | **Legacy** — retained for backward compatibility |

**Canonical Goldbit stack:** use `deployments/local-v2/` and `npm run deploy:local-v2`.

V1 contracts: `OracleManager`, `RulesEngine`, `AllocationEngine`, `TreasuryManager`, `RewardsManager`, `Governance` (no emergency integration on operational modules).
