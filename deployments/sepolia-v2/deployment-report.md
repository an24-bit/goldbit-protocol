# Goldbit V2 Sepolia Deployment Report

| Field | Value |
|-------|-------|
| Generated | 2026-06-19T11:55:59.307Z |
| Network | sepolia |
| Chain ID | 11155111 |
| Deployer | 0x411e9a6fD5347C3705C91B81ef3548406D055218 |
| Stack | V2 (canonical) |
| Manifest | deployments/sepolia-v2/addresses.json |
| Ownership | pending — run transfer-ownership-v2.js |

## Deployed addresses

| Contract | Address |
|----------|---------|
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

## Constructor links

| Contract | Parameter | Target | Address |
|----------|-----------|--------|---------|
| OracleManagerV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| RulesEngineV2 | oracleManager | OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| RulesEngineV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| RulesEngineV2 | recoveryCoordinator | RecoveryCoordinatorV2 | `0x4a2420b0722f24eeffC36b3E65907907DfD04B62` |
| RecoveryCoordinatorV2 | rulesEngine | RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| RecoveryCoordinatorV2 | oracleManager | OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| RecoveryCoordinatorV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| AllocationEngineV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| TreasuryManagerV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| RewardsManagerV2 | rewardToken | GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |
| RewardsManagerV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| GovernanceV2 | emergencyController | EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| GovernanceV2 | governanceExecutor | GovernanceExecutorV2 | `0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e` |
| GovernanceExecutorV2 | governanceV2 | GovernanceV2 | `0xB83809386E7277f85e90055AC842405a07C3C4A0` |
| GovernanceExecutorV2 | oracleManager | OracleManagerV2 | `0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66` |
| GovernanceExecutorV2 | allocationEngine | AllocationEngineV2 | `0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC` |
| GovernanceExecutorV2 | treasuryManager | TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| GovernanceExecutorV2 | rulesEngine | RulesEngineV2 | `0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e` |
| GovernanceExecutorV2 | rewardsManager | RewardsManagerV2 | `0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5` |

## Validation results

| Check | Status | Detail |
|-------|--------|--------|
| Bytecode: GoldbitToken | PASS | 0xB5c0C3fEDe60647A14faD81E9e005268409C742a |
| Bytecode: EmergencyController | PASS | 0x62D95fd7F85252A643fef1aF6af17C889EEFD129 |
| Bytecode: OracleManagerV2 | PASS | 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 |
| Bytecode: RulesEngineV2 | PASS | 0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e |
| Bytecode: RecoveryCoordinatorV2 | PASS | 0x4a2420b0722f24eeffC36b3E65907907DfD04B62 |
| Bytecode: AllocationEngineV2 | PASS | 0x7Ac31E7D05bfda560957C7F243A4284AE2271AfC |
| Bytecode: TreasuryManagerV2 | PASS | 0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF |
| Bytecode: RewardsManagerV2 | PASS | 0xBed3ab580Fb24b3B1D6c090041F9f699C5ce12b5 |
| Bytecode: GovernanceV2 | PASS | 0xB83809386E7277f85e90055AC842405a07C3C4A0 |
| Bytecode: GovernanceExecutorV2 | PASS | 0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e |
| GoldbitToken name/symbol | PASS | Goldbit (GBIT) |
| RulesEngineV2.oracleManager() | PASS | 0xc9e5F54EE8Bf2fCFeFB82C97654aea3cA9321B66 |
| RulesEngineV2.recoveryCoordinator() | PASS | 0x4a2420b0722f24eeffC36b3E65907907DfD04B62 |
| RecoveryCoordinatorV2.rulesEngine() | PASS | 0x01c6A484B9Cc3dC2684fA977e906fCf01D44A27e |
| GovernanceV2.governanceExecutor() | PASS | 0x5bD91F02855c9bDB7Ee1F37cC46E26Ae9b3D832e |
| GovernanceExecutorV2.governanceV2() | PASS | 0xB83809386E7277f85e90055AC842405a07C3C4A0 |
| EmergencyController initial state | PASS | NORMAL |
| Pre-migration module owner is deployer | PASS | 0x411e9a6fD5347C3705C91B81ef3548406D055218 |

## Summary

**Deployment validation: PASSED** — immutable links verified. Ownership migration still required.

## Post-deploy checklist

1. Set `GUARDIAN_MULTISIG_ADDRESS` and `GOVERNANCE_MULTISIG_ADDRESS` in `.env`
2. Run `npm run ownership:transfer-v2`
3. Run `npm run validate:ownership-v2`
4. Populate `feeds.manifest.json` and register oracle feeds via governance
5. Verify contracts on Etherscan
