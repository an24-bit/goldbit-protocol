# Oracle Bootstrap Review — `registerAssetFeed()` Governance Path

**Date:** 2026-06-04  
**Scope:** STEP 41A Task 1 — operational review only (no implementation)  
**Contracts reviewed:** `OracleManagerV2.sol`, `GovernanceExecutorV2.sol`

---

## Current Behaviour

### `OracleManagerV2.registerAssetFeed()`

```solidity
function registerAssetFeed(
    bytes32 assetId,
    address primaryFeed,
    address backupFeed,
    uint256 heartbeatSeconds,
    AssetStatus initialStatus
) external onlyOwner whenOperationsActive nonReentrant
```

- **Caller:** `OracleManagerV2` owner only.
- **Gating:** Requires `EmergencyController` state `NORMAL` (`whenOperationsActive`).
- **Effect:** Creates a new `AssetFeedConfig` entry. Reverts if asset already registered.
- **At deploy:** Owner is deployer (`msg.sender` in constructor).

### `GovernanceExecutorV2` oracle allowlist (v1.0)

The executor exposes **update** actions only:

| Action constant | Target function |
|----------------|-----------------|
| `ORACLE_UPDATE_PRIMARY_V1` (1) | `updatePrimaryFeed` |
| `ORACLE_UPDATE_BACKUP_V1` (2) | `updateBackupFeed` |
| `ORACLE_SET_HEARTBEAT_V1` (3) | `setHeartbeat` |
| `ORACLE_SET_DEVIATION_V1` (4) | `setDeviationThreshold` |

`registerAssetFeed` is **not** in `IOracleManagerGovernance` and **not** handled in `_executeAction`.

### Pre-migration (deployer owns OracleManager)

Deployer can call `registerAssetFeed` directly after deploying `ChainlinkAdapter` / `PythCacheAdapter` instances.

### Post-migration (GovernanceExecutorV2 owns OracleManager)

- **Owner** of `OracleManagerV2` is `GovernanceExecutorV2` (not Ownable itself).
- Executor only acts when `GovernanceV2.executeProposal` calls `executeProposalActions`.
- **No governance path exists** to call `registerAssetFeed` for new assets.
- Existing registered assets can have feeds **updated** via governance (types 1–4).

---

## Post-Migration Behaviour (status quo)

| Operation | Post-migration path |
|-----------|---------------------|
| Register new asset feed | ❌ **Blocked** — no executor action |
| Update primary / backup feed | ✅ Governance proposal → executor |
| Set heartbeat / deviation | ✅ Governance proposal → executor |
| Pause asset oracle | ⚠️ `pauseAssetOracle` is owner-only, not in executor allowlist |
| Unpause asset oracle | ⚠️ `unpauseAssetOracle` is owner-only, requires NORMAL |
| Read prices / health | ✅ Ungated or view-only per spec |

**Sepolia bootstrap implication:** All initial `registerAssetFeed` calls **must** complete before `ownership:transfer-v2`. Adding assets after migration requires either a contract patch or redeploying OracleManager (not practical — immutables elsewhere).

---

## Option Analysis

### Option A — Deployer-only registration forever

**Description:** Initial feed registration is a **one-time bootstrap** performed by deployer pre-migration. All post-migration oracle changes go through governance update actions (primary, backup, heartbeat, deviation).

| Pros | Cons |
|------|------|
| No contract changes for Sepolia | Cannot add new assets post-migration without patch |
| Matches current executor allowlist design | Operational rigidity for testnet iteration |
| Lower governance attack surface (registration is high-impact) | `pauseAssetOracle` still not governable |
| Clear separation: bootstrap vs operations | Mis-timed ownership migration is irreversible for registration |

### Option B — Governance-executable registration after migration

**Description:** Add `ORACLE_REGISTER_ASSET_V1` to `GovernanceExecutorV2` so new feeds can be registered via timelocked proposals after migration.

| Pros | Cons |
|------|------|
| Aligns with long-term DAO/multisig operations | Requires contract change + tests (out of scope for 41A) |
| Enables adding assets on live testnet without redeploy | Registration via governance is high-risk if proposal compromised |
| Consistent with `RULES_REGISTER_ASSET_V1` pattern | Must validate heartbeat bounds, non-zero feeds, duplicate checks |
| Unblocks incorrect README assumption | Timelock delay before new feeds go live |

---

## Risks

| Risk | Option A | Option B |
|------|----------|----------|
| Ownership migrated before feeds registered | 🔴 Critical — permanent registration lockout | 🟡 Recoverable via governance |
| Incomplete feed manifest at bootstrap | 🔴 Protocol unusable for missing assets | 🟡 Can register later via proposal |
| Malicious feed registration | 🟢 Limited to deployer window | 🟡 Mitigated by timelock + multisig |
| Governance allowlist bloat | 🟢 No change | 🟡 New action type to audit |
| `pauseAssetOracle` not governable | 🟡 Both options — guardian global pause only | 🟡 Same unless separate action added |

---

## Recommendation

**Recommend Option B for production/testnet operations** — `registerAssetFeed()` should be **governance-executable after migration**, with bootstrap still performed pre-migration on Sepolia for safety.

**For STEP 42 (first Sepolia deploy) without contract changes:** Operate under **Option A operationally** — register all required feeds in step 3 of `docs/runbooks/SEPOLIA_DEPLOYMENT_SEQUENCE.md` before ownership migration. Treat Option B as a **follow-up contract patch** (STEP 43+), not a blocker if the feed manifest is complete at bootstrap.

---

## Minimal Patch Proposal (DO NOT IMPLEMENT — approval required)

### 1. `IOracleManagerGovernance` interface

```solidity
enum AssetStatus {
    ACTIVE,
    PAUSED
}

function registerAssetFeed(
    bytes32 assetId,
    address primaryFeed,
    address backupFeed,
    uint256 heartbeatSeconds,
    AssetStatus initialStatus
) external;
```

### 2. `GovernanceExecutorV2` constant

```solidity
uint8 public constant ORACLE_REGISTER_ASSET_V1 = 8;
```

### 3. `_executeAction` branch

```solidity
if (actionType == ORACLE_REGISTER_ASSET_V1) {
    (
        bytes32 assetId,
        address primaryFeed,
        address backupFeed,
        uint256 heartbeatSeconds,
        IOracleManagerGovernance.AssetStatus initialStatus
    ) = abi.decode(action.encodedParams, (bytes32, address, address, uint256, IOracleManagerGovernance.AssetStatus));

    if (heartbeatSeconds < MIN_HEARTBEAT_SECONDS || heartbeatSeconds > MAX_HEARTBEAT_SECONDS) {
        revert InvalidHeartbeatBounds();
    }
    _requireContractAddress(primaryFeed);
    _requireContractAddress(backupFeed);

    oracleManager.registerAssetFeed(assetId, primaryFeed, backupFeed, heartbeatSeconds, initialStatus);
    emit ActionExecuted(proposalId, actionType, address(oracleManager));
    return;
}
```

### 4. Test additions (when approved)

- GE-* unit: encode/decode `ORACLE_REGISTER_ASSET_V1`, heartbeat bounds, zero-address rejection.
- GE-INT-* integration: full propose → approve → timelock → execute registers feed on live OracleManager.

### 5. Documentation / tooling

- Add action builder in `test/helpers/governanceActions.js` (or scripts equivalent).
- Update runbook: post-patch, step 3 bootstrap optional for initial assets; new assets via governance.

**Estimated scope:** 1 interface extension, ~25 lines executor, ~4 tests, no OracleManagerV2 logic change (executor calls existing `registerAssetFeed` as owner).

---

## Decision Record

| Question | Answer |
|----------|--------|
| Should `registerAssetFeed` remain deployer-only forever? | **No** — not for long-term operations |
| Should it be governance-executable after migration? | **Yes** — recommended patch |
| Can Sepolia proceed without patch? | **Yes** — if all feeds registered pre-migration per runbook |
| Implement in STEP 41A? | **No** — review and proposal only |
