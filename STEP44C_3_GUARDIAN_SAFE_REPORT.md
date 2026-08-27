# STEP 44C.3 — Guardian Safe Creation Report

**Date:** 2026-06-05  
**Network:** Sepolia (`chainId` 11155111)  
**Scope:** Guardian Safe provisioning (3-of-5) — **no ownership migration**

---

## Status Summary

| Criterion | Status | Notes |
|-----------|--------|-------|
| Guardian signers generated (5) | ✅ | Fresh EOAs — distinct from deployer/treasury |
| Deploy script created | ✅ | `scripts/operator/provision-guardian-safe-sepolia.js` |
| Fork deployment validated | ✅ | Sepolia fork — owners, threshold, ETH receive |
| **On-chain Safe deployed** | ❌ **BLOCKED** | Deployer has **0 Sepolia ETH** |
| `guardian-safe.json` created | ✅ | `safeAddress` empty until on-chain deploy |
| `GUARDIAN_MULTISIG_ADDRESS` recorded | ⏳ | Pending successful deploy |

**Blocker:** Deployer `0x411e9a6fD5347C3705C91B81ef3548406D055218` has **0.0 ETH** on Sepolia. Safe creation requires a funded deployer (~0.01 ETH minimum).

---

## Predicted Guardian Safe (Deterministic)

Fork validation (`validate-guardian-safe-fork.js`) confirms the deployment path. With the locked configuration below, the **CREATE2 address on Sepolia will be:**

| Field | Value |
|-------|-------|
| **Predicted Safe address** | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` |
| **On-chain code (pre-deploy)** | Not present (`cast code` returns `0x`) |
| **Salt nonce** | `44003` (STEP 44C.3) |
| **Safe version** | v1.4.1 (`SafeProxyFactory` + singleton) |

> After funding the deployer, run the provision script — the live Safe will deploy to this address.

---

## Locked Configuration

| Parameter | Value |
|-----------|-------|
| Network | sepolia |
| Signers | 5 |
| Threshold | 3-of-5 |
| Purpose | EmergencyControllerV2 owner |

---

## Guardian Signers (Owners)

| # | Role profile (recommended) | Address |
|---|---------------------------|---------|
| 1 | Protocol engineering lead | `0x655911A819402135A9A38a9e0839682fAE3B2Bd3` |
| 2 | Security / incident lead | `0xA5c35d1403a04C92d702160c5ecc67F73423187c` |
| 3 | Operations / monitoring | `0x9979Bfbe65115555D5e482C32f480cf0E2a50C91` |
| 4 | Independent technical advisor | `0x87fC3bA3167a3216862640550cE9018E6199f339` |
| 5 | Geographic diversity / backup | `0x6ea61E41027Dc96Cf2e5f664b8bB650b31fEDd37` |

### Distinctness checks

| Check | Result |
|-------|--------|
| All five addresses unique | ✅ |
| None equal deployer | ✅ |
| None equal treasury wallets | ✅ |
| Deployer not a signer | ✅ |

Private keys: `deployment/sepolia-v2/operator/guardian-signers.private.env` (**gitignored**).

---

## Validation Results

### V0 — Fork validation (Sepolia state fork)

| Check | Method | Expected | Result |
|-------|--------|----------|--------|
| Safe deploy tx succeeds | `createProxyWithNonce` on fork | Receipt + `ProxyCreation` event | ✅ |
| Owner count | `getOwners()` | 5 | ✅ |
| Threshold | `getThreshold()` | 3 | ✅ |
| Contract code | `getCode(safe)` | Non-empty proxy | ✅ |
| Can receive ETH | 0.001 ETH transfer → balance | > 0 | ✅ |

### V1 — Live Sepolia validation (pending funding)

| Check | Method | Expected | Result |
|-------|--------|----------|--------|
| Safe deployed | `cast code $SAFE` | Non-empty | ❌ Not deployed |
| Owner count | Safe / `getOwners()` | 5 | ⏳ Pending |
| Threshold | Safe / `getThreshold()` | 3 | ⏳ Pending |
| Can receive ETH | Transfer test | Balance increases | ⏳ Pending |

---

## File Locations

| File | Path | Committed | Contents |
|------|------|-----------|----------|
| Guardian Safe manifest | `deployment/sepolia-v2/operator/guardian-safe.json` | Yes | Config (address pending) |
| Guardian signers | `deployment/sepolia-v2/operator/guardian-signers.json` | Yes | 5 owner addresses |
| Signer env addresses | `deployment/sepolia-v2/operator/guardian-signers.credentials.env` | **No** | `GUARDIAN_SIGNER_*_ADDRESS` |
| Signer private keys | `deployment/sepolia-v2/operator/guardian-signers.private.env` | **No** | Offline backup |
| Multisig env (post-deploy) | `deployment/sepolia-v2/operator/guardian-safe.credentials.env` | **No** | `GUARDIAN_MULTISIG_ADDRESS` |
| Provision script | `scripts/operator/provision-guardian-safe-sepolia.js` | Yes | Deploy + validate + write files |
| Fork validator | `scripts/operator/validate-guardian-safe-fork.js` | Yes | Pre-flight without gas |

### `guardian-safe.json` (current)

```json
{
  "safeAddress": "",
  "network": "sepolia",
  "owners": 5,
  "threshold": 3,
  "purpose": "EmergencyControllerV2 owner"
}
```

After successful deploy, `safeAddress` will be set to `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2`.

---

## Complete On-Chain Deploy (Operator Action)

### 1. Fund deployer

Fund `0x411e9a6fD5347C3705C91B81ef3548406D055218` with **≥0.01 Sepolia ETH**:

- [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de)
- [Chainlink Sepolia Faucet](https://faucets.chain.link/sepolia)
- [Google Cloud Sepolia Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia)

### 2. Deploy Guardian Safe

```bash
# From repo root
export SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
# PRIVATE_KEY loaded from deployer.credentials.env automatically, or:
# export PRIVATE_KEY=0x...

node scripts/operator/provision-guardian-safe-sepolia.js
```

### 3. Record in `.env`

```bash
grep -v '^#' deployment/sepolia-v2/operator/guardian-safe.credentials.env >> .env
```

Expected:

```bash
GUARDIAN_MULTISIG_ADDRESS=0x5C1D0131D926322C1751fd9Df26D0C791719a7e2
```

### 4. Post-deploy verify

```bash
cast code 0x5C1D0131D926322C1751fd9Df26D0C791719a7e2 --rpc-url $SEPOLIA_RPC_URL
# Non-empty bytecode expected
```

---

## What Was NOT Done (By Design)

- ❌ Ownership migration (`npm run ownership:transfer-v2`) — deferred to later step
- ❌ `EmergencyController` ownership transfer — not performed
- ❌ Governance Safe creation — separate step (44C.4 pattern)

---

## Security Notes

- Guardian signers are separate from deployer and treasury wallets
- Signer private keys are gitignored — store offline per `GUARDIAN_SAFE_DEPLOYMENT.md`
- Do not set `GUARDIAN_MULTISIG_ADDRESS` in `.env` until on-chain deploy succeeds
- Retire deployer after ownership migration per custody plan

---

## Related Documents

- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/governance/GUARDIAN_MULTISIG_SPEC.md`
- `docs/configuration/SAFE_SETUP_CHECKLIST.md`
- `STEP44C_1_DEPLOYER_REPORT.md`
- `STEP44C_2_TREASURY_WALLETS_REPORT.md`

---

*Guardian signers generated and deployment path validated on Sepolia fork. Live deploy blocked on deployer funding — run provision script after funding to complete STEP 44C.3.*
