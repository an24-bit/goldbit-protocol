# Sepolia Operator Credentials

| File | Committed | Contents |
|------|-----------|----------|
| `deployer.json` | Yes | Public metadata — address, created, network |
| `deployer.credentials.env` | **No** (gitignored) | `DEPLOYER_ADDRESS`, `PRIVATE_KEY` |
| `treasury-wallets.json` | Yes | Treasury addresses + metadata |
| `treasury-wallets.credentials.env` | **No** (gitignored) | `TREASURY_*_WALLET` addresses for `.env` |
| `treasury-wallets.private.env` | **No** (gitignored) | Private keys for offline backup only |
| `guardian-signers.json` | Yes | Guardian Safe owner addresses (5) |
| `guardian-signers.credentials.env` | **No** (gitignored) | `GUARDIAN_SIGNER_*_ADDRESS` lines |
| `guardian-signers.private.env` | **No** (gitignored) | Signer private keys — offline backup only |
| `guardian-safe.json` | Yes | Guardian Safe address + config (after STEP 44C.3) |
| `guardian-safe.credentials.env` | **No** (gitignored) | `GUARDIAN_MULTISIG_ADDRESS` |
| `governance-signers.json` | Yes | Governance Safe owner addresses (5) |
| `governance-signers.credentials.env` | **No** (gitignored) | `GOVERNANCE_SIGNER_*_ADDRESS` lines |
| `governance-signers.private.env` | **No** (gitignored) | Signer private keys — offline backup only |
| `governance-safe.json` | Yes | Governance Safe address + config |
| `governance-safe.credentials.env` | **No** (gitignored) | `GOVERNANCE_MULTISIG_ADDRESS` |

## Usage

1. Copy credentials into root `.env` (never commit `.env`):

```bash
# From repo root
grep -v '^#' deployment/sepolia-v2/operator/deployer.credentials.env >> .env
grep -v '^#' deployment/sepolia-v2/operator/treasury-wallets.credentials.env >> .env
# Merge remaining values from deployments/sepolia-v2/env.template
```

2. Fund deployer on Sepolia (≥0.15 ETH recommended) — see `docs/configuration/DEPLOYER_SETUP.md`.

3. Fund deployer on Sepolia (≥0.01 ETH for Safe deploy; ≥0.15 ETH recommended for full protocol deploy).

4. Create Guardian Safe (STEP 44C.3):

```bash
SEPOLIA_RPC_URL=... node scripts/operator/provision-guardian-safe-sepolia.js
grep -v '^#' deployment/sepolia-v2/operator/guardian-safe.credentials.env >> .env
```

5. Create Governance Safe (STEP 44C.4):

```bash
SEPOLIA_RPC_URL=... npm run provision:governance-safe
grep -v '^#' deployment/sepolia-v2/operator/governance-safe.credentials.env >> .env
```

6. Finalize `.env` and validate readiness (STEP 44C.5):

```bash
# Merge operator credentials into root .env (see deployments/sepolia-v2/env.template)
npm run validate:deployment-readiness
```

7. Verify deployer balance:

```bash
cast balance 0x411e9a6fD5347C3705C91B81ef3548406D055218 --rpc-url $SEPOLIA_RPC_URL
```

## Security

- Deployer is for Sepolia protocol operations only.
- Do not use for personal funds or mainnet.
- Rotate/retire key after ownership migration per `docs/reviews/TOKEN_CUSTODY_PLAN.md`.
