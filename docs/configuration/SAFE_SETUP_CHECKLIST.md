# Safe Setup Checklist — Sepolia

**Network:** Sepolia (`chainId` 11155111)  
**Configuration:** 5 signers, 3-of-5 threshold (both Safes)  
**Prerequisite:** Complete before `npm run ownership:transfer-v2`

Record completed addresses in `.env`:

```bash
GUARDIAN_MULTISIG_ADDRESS=0x...
GOVERNANCE_MULTISIG_ADDRESS=0x...
```

---

## Pre-Flight

| # | Item | Guardian | Governance | Done |
|---|------|----------|------------|------|
| 1 | Five signer EOAs identified per Safe | ☐ | ☐ | |
| 2 | ≤1 signer overlap between Safes | ☐ | ☐ | |
| 3 | Deployer EOA is NOT a signer on either Safe | ☐ | ☐ | |
| 4 | Each signer has ≥0.005 Sepolia ETH for signing | ☐ | ☐ | |
| 5 | Offline signer registry prepared (encrypted) | ☐ | ☐ | |

---

## Guardian Safe Creation

**Purpose:** Owns `EmergencyController` — emergency pause / incident lifecycle.

| # | Step | Done |
|---|------|------|
| 1 | Open [https://app.safe.global](https://app.safe.global) | ☐ |
| 2 | Connect wallet; select **Sepolia** | ☐ |
| 3 | Create new Safe | ☐ |
| 4 | Add **5 owner addresses** (verify checksums) | ☐ |
| 5 | Set threshold **3** | ☐ |
| 6 | Confirm creation transaction | ☐ |
| 7 | Record Safe address → `GUARDIAN_MULTISIG_ADDRESS` | ☐ |
| 8 | Verify on Sepolia Etherscan: contract code present | ☐ |
| 9 | Settings → Owners = 5, Threshold = 3 | ☐ |

### Guardian signer roles (recommended)

| Slot | Profile |
|------|---------|
| 1 | Protocol engineering lead |
| 2 | Security / incident lead |
| 3 | Operations / monitoring |
| 4 | Independent technical advisor |
| 5 | Geographic diversity / backup |

---

## Governance Safe Creation

**Purpose:** Owns `GovernanceV2` — proposals, timelock, module policy via executor.

| # | Step | Done |
|---|------|------|
| 1 | Create **separate** Safe on Sepolia (do not reuse Guardian) | ☐ |
| 2 | Add **5 owner addresses** | ☐ |
| 3 | Set threshold **3** | ☐ |
| 4 | Confirm creation transaction | ☐ |
| 5 | Record Safe address → `GOVERNANCE_MULTISIG_ADDRESS` | ☐ |
| 6 | Verify `GOVERNANCE_MULTISIG_ADDRESS ≠ GUARDIAN_MULTISIG_ADDRESS` | ☐ |
| 7 | Settings → Owners = 5, Threshold = 3 | ☐ |

### Governance signer roles (recommended)

| Slot | Profile |
|------|---------|
| 1 | Protocol / engineering lead |
| 2 | Treasury / finance operations |
| 3 | Risk / allocation committee |
| 4 | Community or external advisor |
| 5 | Independent technical reviewer |

---

## Signer Onboarding (per signer, both Safes)

| # | Task | Done |
|---|------|------|
| 1 | Provision dedicated EOA (hardware wallet preferred) | ☐ |
| 2 | Fund with Sepolia ETH (~0.005 minimum) | ☐ |
| 3 | Install Safe web or mobile app | ☐ |
| 4 | Confirm address visible in Safe owner list | ☐ |
| 5 | Complete test signature (see Verification) | ☐ |
| 6 | Store encrypted recovery backup offline | ☐ |
| 7 | Sign role acknowledgment (offline policy doc) | ☐ |

---

## Threshold Configuration

| Safe | Owners | Threshold | Change requires |
|------|--------|-----------|-----------------|
| Guardian | 5 | 3 | 3-of-5 Safe tx |
| Governance | 5 | 3 | 3-of-5 Safe tx |

**Policy:**

- Do **not** lower threshold to 2-of-5.
- Do **not** increase to 4-of-5 on testnet without ops review.

---

## Verification Drills

### V1 — Safe config (both Safes)

```bash
# Replace addresses
cast code $GUARDIAN_MULTISIG_ADDRESS --rpc-url $SEPOLIA_RPC_URL
cast code $GOVERNANCE_MULTISIG_ADDRESS --rpc-url $SEPOLIA_RPC_URL
# Both must return non-empty bytecode
```

### V2 — Signing drill (each Safe)

| # | Action | Done |
|---|--------|------|
| 1 | Propose 0 ETH self-transfer in Safe UI | ☐ Guardian |
| 2 | Collect 3 signatures | ☐ Guardian |
| 3 | Execute transaction | ☐ Guardian |
| 4 | Repeat for Governance Safe | ☐ Governance |

### V3 — Post-migration (after ownership transfer)

```bash
cast call $EMERGENCY_CONTROLLER "owner()(address)" --rpc-url $SEPOLIA_RPC_URL
# == GUARDIAN_MULTISIG_ADDRESS

cast call $GOVERNANCE_V2 "owner()(address)" --rpc-url $SEPOLIA_RPC_URL
# == GOVERNANCE_MULTISIG_ADDRESS
```

---

## Sign-Off

| Field | Guardian Safe | Governance Safe |
|-------|---------------|-----------------|
| Address | | |
| Deploy tx hash | | |
| Deploy date (UTC) | | |
| Threshold verified | ☐ | ☐ |
| Signing drill passed | ☐ | ☐ |
| Recorded in `.env` | ☐ | ☐ |

**Approved by:** _______________ **Date:** _______________

---

## Related Documents

- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/governance/GOVERNANCE_SAFE_DEPLOYMENT.md`
- `docs/configuration/DEPLOYER_SETUP.md`
- `deployments/sepolia-v2/env.template`
