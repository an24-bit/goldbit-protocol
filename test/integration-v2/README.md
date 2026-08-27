# Integration tests — canonical V2 stack

Uses `helpers/deploy.js` to deploy the full Goldbit V2 protocol (same graph as `npm run deploy:local-v2`).

| Flow | File | Scope |
|------|------|--------|
| 1 | `flow01-emergency-oracle-rules.test.js` | EmergencyController → OracleManagerV2 → RulesEngineV2 |
| 2 | `flow02-allocation.test.js` | AllocationEngineV2 rebalance + pause |
| 3 | `flow03-treasury.test.js` | TreasuryManagerV2 distribution + pause |
| 4 | `flow04-rewards.test.js` | RewardsManagerV2 claims + pause |
| 5 | `flow05-governance.test.js` | GovernanceV2 lifecycle + cancel during pause |
| 6 | `flow06-global-pause.test.js` | Cross-module PAUSED matrix (IT-EC-02) |

Legacy V1 integration tests remain in `test/integration/`.

Run all tests: `npm test`
