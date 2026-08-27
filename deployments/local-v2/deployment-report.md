# Goldbit V2 Local Deployment Report

| Field | Value |
|-------|-------|
| Generated | 2026-06-05T14:53:34.574Z |
| Network | hardhat |
| Deployer | 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 |
| Stack | V2 (canonical) |
| Manifest | deployments/local-v2/addresses.json |

## Deployed addresses

| Contract | Address |
|----------|---------|
| GoldbitToken | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| OracleManagerV2 | `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0` |
| RulesEngineV2 | `0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9` |
| RecoveryCoordinatorV2 | `0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9` |
| AllocationEngineV2 | `0x5FC8d32690cc91D4c39d9d3abcBD16989F875707` |
| TreasuryManagerV2 | `0x0165878A594ca255338adfa4d48449f69242Eb8F` |
| RewardsManagerV2 | `0xa513E6E4b8f2a923D98304ec87F64353C4D5C853` |
| GovernanceV2 | `0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6` |
| GovernanceExecutorV2 | `0x8A791620dd6260079BF849Dc5567aDC3F2FdC318` |

## Constructor links

| Contract | Parameter | Target | Address |
|----------|-----------|--------|---------|
| OracleManagerV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| RulesEngineV2 | oracleManager | OracleManagerV2 | `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0` |
| RulesEngineV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| RulesEngineV2 | recoveryCoordinator | RecoveryCoordinatorV2 | `0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9` |
| RecoveryCoordinatorV2 | rulesEngine | RulesEngineV2 | `0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9` |
| RecoveryCoordinatorV2 | oracleManager | OracleManagerV2 | `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0` |
| RecoveryCoordinatorV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| AllocationEngineV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| TreasuryManagerV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| RewardsManagerV2 | rewardToken | GoldbitToken | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| RewardsManagerV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| GovernanceV2 | emergencyController | EmergencyController | `0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` |
| GovernanceV2 | governanceExecutor | GovernanceExecutorV2 | `0x8A791620dd6260079BF849Dc5567aDC3F2FdC318` |
| GovernanceExecutorV2 | governanceV2 | GovernanceV2 | `0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6` |

## Validation results

| Check | Status | Detail |
|-------|--------|--------|
| Bytecode: GoldbitToken | PASS | 0x5FbDB2315678afecb367f032d93F642f64180aa3 |
| Bytecode: EmergencyController | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| Bytecode: OracleManagerV2 | PASS | 0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0 |
| Bytecode: RulesEngineV2 | PASS | 0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9 |
| Bytecode: RecoveryCoordinatorV2 | PASS | 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9 |
| Bytecode: AllocationEngineV2 | PASS | 0x5FC8d32690cc91D4c39d9d3abcBD16989F875707 |
| Bytecode: TreasuryManagerV2 | PASS | 0x0165878A594ca255338adfa4d48449f69242Eb8F |
| Bytecode: RewardsManagerV2 | PASS | 0xa513E6E4b8f2a923D98304ec87F64353C4D5C853 |
| Bytecode: GovernanceV2 | PASS | 0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6 |
| Bytecode: GovernanceExecutorV2 | PASS | 0x8A791620dd6260079BF849Dc5567aDC3F2FdC318 |
| GoldbitToken name/symbol | PASS | Goldbit (GBIT) |
| RulesEngineV2.oracleManager() | PASS | 0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0 |
| OracleManagerV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| RulesEngineV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| RulesEngineV2.recoveryCoordinator() | PASS | 0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9 |
| RecoveryCoordinatorV2.rulesEngine() | PASS | 0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9 |
| AllocationEngineV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| TreasuryManagerV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| RewardsManagerV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| GovernanceV2.emergencyController() | PASS | 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512 |
| GovernanceV2.governanceExecutor() | PASS | 0x8A791620dd6260079BF849Dc5567aDC3F2FdC318 |
| GovernanceExecutorV2.governanceV2() | PASS | 0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6 |
| TreasuryManagerV2 routing wallets | PASS | 5 wallets configured |
| RewardsManagerV2.rewardToken() | PASS | 0x5FbDB2315678afecb367f032d93F642f64180aa3 |
| AllocationEngineV2 total allocation | PASS | 10000 BPS |
| EmergencyController initial state | PASS | NORMAL |
| GovernanceV2 timelock duration | PASS | 172800 seconds (48h) |

## Summary

**Deployment validation: PASSED** — all immutable links and smoke checks succeeded.

> Legacy V1 addresses remain at `deployments/local/addresses.json` (deploy via `npm run deploy:local`).
