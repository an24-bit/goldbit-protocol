# Blueprint Sepolia Deployment Report

**Date:** 2026-07-04T14:44:17.173Z  
**Deployer:** 0x411e9a6fD5347C3705C91B81ef3548406D055218  
**Status:** blueprint-prototype (NOT live UK consumer product)

## Deployed modules

| Contract | Address |
|----------|---------|
| FeeCollector | `0xf40Fb6bD8b09Bb0963BD3FDa51644624F39E8247` |
| SepoliaDemoStablecoin | `0x2259d81D323892d45780718392b9F9f960623677` |
| ClientPoolLedgerStub | `0xf4147f7eF80F6bd74e12B6465CEcf90Ef8d5D053` |
| VestingFactory | `0xD5C9fD1bAE686a2A97A4696D74b3EB860f4A431E` |

## Linked core (unchanged)

| Contract | Address |
|----------|---------|
| TreasuryManagerV2 | `0xF210206C29BbDDa6BB59A8c406dFc024903Bc3CF` |
| EmergencyController | `0x62D95fd7F85252A643fef1aF6af17C889EEFD129` |
| GoldbitToken | `0xB5c0C3fEDe60647A14faD81E9e005268409C742a` |

## Validate

```bash
npm run validate:blueprint-sepolia
```

## Demo deposit (test wallet)

1. Mint demo stablecoin to your wallet (owner can mint on MockStablecoin)
2. Approve `FeeCollector` for deposit amount
3. Call `ClientPoolLedgerStub.deposit(grossAmount)`
4. Call `TreasuryManagerV2.distributeFees(demoStablecoinAddress)` to split fees

*See docs/regulatory/Goldbit_10_10_Blueprint.md*
