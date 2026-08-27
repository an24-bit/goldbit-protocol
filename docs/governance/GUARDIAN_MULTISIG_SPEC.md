# Guardian Multisig Specification — Goldbit V2

**Version:** 1.0  
**Status:** Planning (STEP 42) — not deployed  
**On-chain target:** `EmergencyController` owner  
**Off-chain implementation:** Safe (Gnosis Safe) on Sepolia

---

## Purpose

The Guardian Multisig is Goldbit V2's **dedicated emergency operational authority**. It exists to protect users, treasury, and protocol integrity during incidents — without exercising day-to-day governance, allocation, or upgrade power.

The Guardian is the **sole direct on-chain owner** of `EmergencyController`. Through emergency state propagation, it controls protocol-wide pause and incident lifecycle for all V2 operational modules.

---

## Responsibilities

| Area | Guardian responsibility |
|------|----------------------|
| **Incident detection** | Monitor oracles, treasury flows, anomalous transactions, deployment health |
| **Emergency pause** | Activate global pause when credible threat or failure detected |
| **Incident review** | Transition from `PAUSED` → `INCIDENT_REVIEW` after initial containment |
| **Operational resume** | Return protocol to `NORMAL` after root cause addressed |
| **Documentation** | Record incident reference, description, and post-mortem |
| **Coordination** | Liaise with Governance Multisig during extended incidents |
| **Signer hygiene** | Maintain key security, rotation, and availability |

### Out of scope (Governance Multisig)

| Area | Not Guardian responsibility |
|------|----------------------------|
| Proposal creation / approval / execution | Governance Multisig |
| Allocation model changes | Governance → Executor |
| Treasury wallet routing updates | Governance → Executor |
| Oracle feed registration / updates | Governance → Executor |
| Rules engine asset registration | Governance → Executor |
| Rewards participant administration | Executor-owned module (no executor path today) |
| Protocol upgrades | Not applicable — V2 is non-proxy |
| GBIT token custody | Operational policy — not Guardian-owned contract |

---

## Powers

### Direct on-chain (via `EmergencyController` ownership)

| Function | Effect | State transition |
|----------|--------|------------------|
| `activatePause(ref, description)` | Halts protected mutators protocol-wide | `NORMAL` → `PAUSED` |
| `startIncidentReview()` | Begins formal review after pause | `PAUSED` → `INCIDENT_REVIEW` |
| `resumeOperations()` | Restores normal operations | `INCIDENT_REVIEW` → `NORMAL` |

### Indirect effects (via emergency gating)

When state is not `NORMAL`, all V2 modules with `whenOperationsActive` revert protected operations:

- `OracleManagerV2` — price reads (validated), feed admin (except per-asset pause)
- `RulesEngineV2` — drawdown, safety exit, recovery triggers
- `AllocationEngineV2` — allocation updates, rebalance planning
- `TreasuryManagerV2` — fee distribution, wallet updates
- `RewardsManagerV2` — registration, claims, balance updates
- `GovernanceV2` — create, approve, execute, timelock updates
- `RecoveryCoordinatorV2` — assessment submissions

**Views and monitoring** remain available during pause per Emergency Integration Specification v1.0.

### What Guardian cannot do on-chain today

| Action | Actual owner | Guardian access |
|--------|--------------|-----------------|
| Per-asset oracle pause (`pauseAssetOracle`) | `OracleManagerV2` owner (Executor) | ❌ Not direct |
| Oracle feed updates | Executor via governance | ❌ |
| Treasury wallet changes | Executor via governance | ❌ |
| Cancel governance proposals | Governance Multisig | ❌ |
| Transfer module ownership | Respective owners | ❌ |

> **Operational note:** Global pause is the Guardian's primary oracle/treasury protection lever. Per-asset oracle pause requires a governance proposal or future executor allowlist extension.

---

## Limitations

1. **Single contract ownership** — Guardian owns only `EmergencyController`.
2. **No governance veto** — Cannot block or force governance proposals.
3. **No treasury control** — Cannot redirect fees or change wallet addresses.
4. **No unilateral resume from PAUSED** — Must pass through `INCIDENT_REVIEW`.
5. **No module admin** — Cannot call owner functions on Oracle, Rules, Treasury, etc.
6. **Immutable wiring** — Cannot rewire RecoveryCoordinator, Executor, or immutables.
7. **Testnet scope** — Sepolia Guardian is for public testnet; mainnet may require stricter policy.

---

## Emergency Authority Model

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> PAUSED : Guardian activatePause
    PAUSED --> INCIDENT_REVIEW : Guardian startIncidentReview
    INCIDENT_REVIEW --> NORMAL : Guardian resumeOperations
```

| State | Protocol behaviour | Guardian action available |
|-------|-------------------|---------------------------|
| `NORMAL` | Full operations | `activatePause` |
| `PAUSED` | Protected mutators blocked; monitoring active | `startIncidentReview` |
| `INCIDENT_REVIEW` | Still blocked; formal review | `resumeOperations` |

**Authority principle:** Guardian authority is **reactive and protective**, not **constructive or allocative**.

---

## Operational Procedures

### Standard incident response (summary)

Full detail: `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`

1. **Detect** — Alert or manual observation of anomaly.
2. **Classify** — Assign severity (Critical / High / Medium / Low).
3. **Contain** — If Critical/High: `activatePause` via Safe.
4. **Investigate** — Gather logs, oracle health, treasury flows.
5. **Review** — `startIncidentReview` when initial containment complete.
6. **Remediate** — Coordinate with Governance Multisig if config changes needed.
7. **Resume** — `resumeOperations` after sign-off.
8. **Post-mortem** — Document within 48h.

### Safe transaction pattern

```
Guardian Safe → EmergencyController.activatePause(incidentRef, description)
  → wait threshold confirmations (3-of-5)
  → execute on Sepolia
```

### Incident reference format

```
incidentRef = keccak256("GB-INC-YYYY-MM-DD-NNN")  // or human-readable bytes32 ticket ID
description   = "Concise human-readable summary"
```

---

## Signer Configuration

### Recommendation

| Parameter | Value | Reasoning |
|-----------|-------|-----------|
| **Signers** | **5** | Balances geographic/organizational diversity with operational practicality on testnet |
| **Threshold** | **3** | 60% quorum — prevents single-signer pause while allowing response if two signers unavailable |

### Reasoning — 5 signers

- **Diversity:** Distinct individuals/teams reduce correlated compromise (travel, device loss, employer conflict).
- **Availability:** On testnet, 5 is large enough for rotation without mainnet-grade overhead.
- **Cost:** Safe transactions scale with signer count off-chain, not on-chain gas.
- **Precedent:** Common industry pattern for protocol guardian sets (4–7 signers).

### Reasoning — 3-of-5 threshold

- **Not 1-of-N:** Single compromised key must not pause production protocol.
- **Not 5-of-5:** Unavailable signers must not block emergency response during real incidents.
- **3-of-5:** Requires majority coalition — aligns with "deliberate emergency action" without paralysis.
- **vs 2-of-5:** 2-of-5 is faster but vulnerable to two compromised keys; unacceptable for guardian role.

### Signer role profile (recommended)

| # | Role profile | Requirements |
|---|--------------|--------------|
| 1 | Protocol engineering lead | Understands contract pause impact |
| 2 | Security / incident lead | Runs triage and post-mortems |
| 3 | Operations / monitoring | Oracle and treasury anomaly detection |
| 4 | Independent technical advisor | Outside day-to-day deploy team |
| 5 | Backup / geographic diversity | Different timezone from signers 1–3 |

### Signer restrictions

- ❌ Same person holding majority of Guardian **and** Governance keys
- ❌ Deployer hot wallet as Guardian signer (post-migration)
- ❌ Shared hardware wallet across multiple signer slots
- ✅ Hardware wallet or institutional key management preferred

---

## Relationship to Other Authorities

```mermaid
flowchart LR
    G[Guardian Safe] -->|owns| EC[EmergencyController]
    Gov[Governance Safe] -->|owns| GV[GovernanceV2]
    GV -->|executes via| EX[GovernanceExecutorV2]
    EX -->|owns| MOD[Oracle Rules Allocation Treasury Rewards]
    EC -->|gates| MOD
    EC -->|gates| GV
```

---

## Environment Reference

```bash
GUARDIAN_MULTISIG_ADDRESS=0x...   # Safe address after STEP 43 deploy
```

Recorded in `deployments/sepolia-v2/addresses.json` → `guardianMultisig` at ownership migration.

---

## Related Documents

- `docs/governance/AUTHORITY_MATRIX.md`
- `docs/governance/GUARDIAN_SAFE_DEPLOYMENT.md`
- `docs/governance/OWNERSHIP_TARGETS.md`
- `docs/runbooks/GUARDIAN_INCIDENT_RESPONSE.md`
- `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` (step 6)
