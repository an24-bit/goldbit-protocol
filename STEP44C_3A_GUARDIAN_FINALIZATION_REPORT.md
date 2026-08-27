# STEP 44C.3A — Fund Deployer & Finalize Guardian Safe Report

**Date:** 2026-06-05  
**Network:** Sepolia (`chainId` 11155111)  
**Scope:** Fund deployer, deploy Guardian Safe live, validate — no ownership migration

---

## Final Status: ✅ COMPLETE

| Criterion | Status |
|-----------|--------|
| Guardian Safe live on Sepolia | ✅ |
| Address recorded | ✅ |
| `guardian-safe.json` updated | ✅ |
| `GUARDIAN_MULTISIG_ADDRESS` available | ✅ |
| Validation passed | ✅ |

---

## Guardian Safe

| Field | Value |
|-------|-------|
| **Safe address** | `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` |
| **Deployment tx** | `0xf4579731a6c3827a86e88bdfdac71382ccf3ad4a1e150045702d554c82f0f50c` |
| **Block** | `10995838` |
| **Network** | sepolia |
| **Owners** | 5 |
| **Threshold** | 3-of-5 |
| **Purpose** | EmergencyControllerV2 owner |

**Etherscan:** [Safe deploy tx](https://sepolia.etherscan.io/tx/0xf4579731a6c3827a86e88bdfdac71382ccf3ad4a1e150045702d554c82f0f50c) · [Safe contract](https://sepolia.etherscan.io/address/0x5C1D0131D926322C1751fd9Df26D0C791719a7e2)

---

## Deployer Funding

| Field | Value |
|-------|-------|
| **Deployer** | `0x411e9a6fD5347C3705C91B81ef3548406D055218` |
| **Balance before** | 0.0 ETH |
| **Balance after funding** | 0.055 ETH |
| **Balance after Safe deploy** | ~0.053 ETH (deploy + 0.001 ETH validation transfer) |
| **Funding source** | Sepolia PoW Faucet ([pk910](https://sepolia-faucet.pk910.de)) |
| **Minimum met** | ✅ (≥0.01 ETH) |
| **Recommended met** | ✅ (≥0.05 ETH) |

---

## Owner List

| # | Address |
|---|---------|
| 1 | `0x655911A819402135A9A38a9e0839682fAE3B2Bd3` |
| 2 | `0xA5c35d1403a04C92d702160c5ecc67F73423187c` |
| 3 | `0x9979Bfbe65115555D5e482C32f480cf0E2a50C91` |
| 4 | `0x87fC3bA3167a3216862640550cE9018E6199f339` |
| 5 | `0x6ea61E41027Dc96Cf2e5f664b8bB650b31fEDd37` |

---

## Validation Results

| Check | Method | Expected | Result |
|-------|--------|----------|--------|
| Safe deployed | `getCode(safe)` | Non-empty bytecode | ✅ (344 bytes) |
| Owner count | `getOwners()` | 5 | ✅ |
| Threshold | `getThreshold()` | 3 | ✅ |
| Owners match manifest | Compare to `guardian-signers.json` | All 5 match | ✅ |
| Can receive ETH | Post-deploy 0.001 ETH transfer | Balance > 0 | ✅ (0.001 ETH) |
| Address matches output | `guardian-safe.json` vs deploy log | Same address | ✅ |

---

## Environment Variable

```bash
GUARDIAN_MULTISIG_ADDRESS=0x5C1D0131D926322C1751fd9Df26D0C791719a7e2
```

Copy to root `.env`:

```bash
grep -v '^#' deployment/sepolia-v2/operator/guardian-safe.credentials.env >> .env
```

---

## File Locations

| File | Path | Status |
|------|------|--------|
| Guardian Safe manifest | `deployment/sepolia-v2/operator/guardian-safe.json` | ✅ Updated |
| Credentials (gitignored) | `deployment/sepolia-v2/operator/guardian-safe.credentials.env` | ✅ Created |
| Deploy metadata | `deployment/sepolia-v2/operator/guardian-safe.manifest.json` | ✅ Created |
| Guardian signers | `deployment/sepolia-v2/operator/guardian-signers.json` | ✅ (unchanged) |
| Balance checker | `scripts/operator/check-balance.js` | ✅ Added |
| Fund script | `scripts/operator/fund-deployer-pow-sepolia.js` | ✅ Added |
| Provision script | `scripts/operator/provision-guardian-safe-sepolia.js` | ✅ Executed |

### `guardian-safe.json`

```json
{
  "safeAddress": "0x5C1D0131D926322C1751fd9Df26D0C791719a7e2",
  "network": "sepolia",
  "owners": 5,
  "threshold": 3,
  "purpose": "EmergencyControllerV2 owner"
}
```

---

## Commands Executed

```bash
npm run check:balance          # 0.055 ETH — funded
npm run provision:guardian-safe  # live deploy succeeded
```

---

## What Was NOT Done (By Design)

- ❌ Ownership migration — `EmergencyController` still deployer-owned
- ❌ Governance Safe creation — separate step

---

## Next Steps

| # | Action |
|---|--------|
| 1 | Add `GUARDIAN_MULTISIG_ADDRESS` to root `.env` |
| 2 | Create Governance Safe (44C.4 pattern) |
| 3 | Complete remaining `.env` fields |
| 4 | `npm run deploy:sepolia-v2` when ready |
| 5 | Ownership migration after protocol deploy |

---

## Related Documents

- `STEP44C_3_GUARDIAN_SAFE_REPORT.md`
- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/configuration/SAFE_SETUP_CHECKLIST.md`

---

*Guardian Safe is live on Sepolia at `0x5C1D0131D926322C1751fd9Df26D0C791719a7e2` with 3-of-5 configuration validated.*
