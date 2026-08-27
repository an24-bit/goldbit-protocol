const fs = require("fs");
const { ethers } = require("hardhat");
const { getManifestPath } = require("./v2-paths");

const MODULE_OWNABLE_CONTRACTS = [
  "OracleManagerV2",
  "RulesEngineV2",
  "AllocationEngineV2",
  "TreasuryManagerV2",
  "RewardsManagerV2",
];

const OWNERSHIP_TRANSFER_SEQUENCE = [
  { contract: "EmergencyController", targetKey: "guardianMultisig", label: "Guardian Multisig" },
  { contract: "GovernanceV2", targetKey: "governanceMultisig", label: "Governance Multisig" },
  { contract: "OracleManagerV2", targetKey: "governanceExecutor", label: "GovernanceExecutorV2" },
  { contract: "RulesEngineV2", targetKey: "governanceExecutor", label: "GovernanceExecutorV2" },
  { contract: "AllocationEngineV2", targetKey: "governanceExecutor", label: "GovernanceExecutorV2" },
  { contract: "TreasuryManagerV2", targetKey: "governanceExecutor", label: "GovernanceExecutorV2" },
  { contract: "RewardsManagerV2", targetKey: "governanceExecutor", label: "GovernanceExecutorV2" },
];

function loadManifest(networkKey = "sepolia-v2", manifestPath = null) {
  const filePath = manifestPath || getManifestPath(networkKey);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Manifest not found: ${filePath}`);
  }
  const manifest = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const contracts = manifest.contracts || manifest;
  return { manifest, contracts, filePath };
}

function resolveOwnershipTargets(manifest, env = process.env) {
  const contracts = manifest.contracts || {};
  const guardianMultisig =
    env.GUARDIAN_MULTISIG_ADDRESS || manifest.guardianMultisig || null;
  const governanceMultisig =
    env.GOVERNANCE_MULTISIG_ADDRESS || manifest.governanceMultisig || null;
  const governanceExecutor =
    contracts.GovernanceExecutorV2 || manifest.governanceExecutor || null;

  return {
    guardianMultisig,
    governanceMultisig,
    governanceExecutor,
  };
}

function getExpectedOwner(contractName, phase, targets) {
  if (phase === "pre") {
    return { role: "deployer", address: null };
  }

  switch (contractName) {
    case "EmergencyController":
      return { role: "guardianMultisig", address: targets.guardianMultisig };
    case "GovernanceV2":
      return { role: "governanceMultisig", address: targets.governanceMultisig };
    case "OracleManagerV2":
    case "RulesEngineV2":
    case "AllocationEngineV2":
    case "TreasuryManagerV2":
    case "RewardsManagerV2":
      return { role: "governanceExecutor", address: targets.governanceExecutor };
    default:
      return null;
  }
}

async function readOwner(contractAddress) {
  const contract = await ethers.getContractAt(
    ["function owner() view returns (address)"],
    contractAddress
  );
  return contract.owner();
}

async function validateImmutableLinks(contracts) {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });

  const governanceV2 = await ethers.getContractAt("GovernanceV2", contracts.GovernanceV2);
  const governanceExecutor = await ethers.getContractAt(
    "GovernanceExecutorV2",
    contracts.GovernanceExecutorV2
  );
  const rulesEngine = await ethers.getContractAt("RulesEngineV2", contracts.RulesEngineV2);
  const recoveryCoordinator = await ethers.getContractAt(
    "RecoveryCoordinatorV2",
    contracts.RecoveryCoordinatorV2
  );

  const executorFromGov = await governanceV2.governanceExecutor();
  add(
    "GovernanceV2.governanceExecutor",
    eq(executorFromGov, contracts.GovernanceExecutorV2),
    `${executorFromGov} -> ${contracts.GovernanceExecutorV2}`
  );

  const govFromExecutor = await governanceExecutor.governanceV2();
  add(
    "GovernanceExecutorV2.governanceV2",
    eq(govFromExecutor, contracts.GovernanceV2),
    `${govFromExecutor} -> ${contracts.GovernanceV2}`
  );

  const recoveryFromRules = await rulesEngine.recoveryCoordinator();
  add(
    "RulesEngineV2.recoveryCoordinator",
    eq(recoveryFromRules, contracts.RecoveryCoordinatorV2),
    `${recoveryFromRules} -> ${contracts.RecoveryCoordinatorV2}`
  );

  const rulesFromRecovery = await recoveryCoordinator.rulesEngine();
  add(
    "RecoveryCoordinatorV2.rulesEngine",
    eq(rulesFromRecovery, contracts.RulesEngineV2),
    `${rulesFromRecovery} -> ${contracts.RulesEngineV2}`
  );

  const oracleFromRecovery = await recoveryCoordinator.oracleManager();
  add(
    "RecoveryCoordinatorV2.oracleManager",
    eq(oracleFromRecovery, contracts.OracleManagerV2),
    `${oracleFromRecovery} -> ${contracts.OracleManagerV2}`
  );

  const oracleFromRules = await rulesEngine.oracleManager();
  add(
    "RulesEngineV2.oracleManager",
    eq(oracleFromRules, contracts.OracleManagerV2),
    `${oracleFromRules} -> ${contracts.OracleManagerV2}`
  );

  const rewardsFromExecutor = await governanceExecutor.rewardsManager();
  add(
    "GovernanceExecutorV2.rewardsManager",
    eq(rewardsFromExecutor, contracts.RewardsManagerV2),
    `${rewardsFromExecutor} -> ${contracts.RewardsManagerV2}`
  );

  return checks;
}

async function validateOwnershipState({ contracts, phase, targets, deployer }) {
  const checks = [];
  const ownableContracts = [
    "EmergencyController",
    "GovernanceV2",
    ...MODULE_OWNABLE_CONTRACTS,
  ];

  for (const name of ownableContracts) {
    const address = contracts[name];
    if (!address) {
      checks.push({
        name: `${name}.owner`,
        ok: false,
        detail: "missing contract address in manifest",
      });
      continue;
    }

    const owner = await readOwner(address);
    const expected = getExpectedOwner(name, phase, targets);
    let expectedAddress = expected.address;

    if (phase === "pre") {
      expectedAddress = deployer;
    }

    const ok = expectedAddress && eq(owner, expectedAddress);
    checks.push({
      name: `${name}.owner`,
      ok,
      detail: ok
        ? `${owner} (${expected.role})`
        : `got ${owner}, expected ${expectedAddress || expected.role}`,
    });
  }

  return checks;
}

function manifestIsDeployed(contracts) {
  const required = [
    "GoldbitToken",
    "EmergencyController",
    "OracleManagerV2",
    "RulesEngineV2",
    "AllocationEngineV2",
    "TreasuryManagerV2",
    "RewardsManagerV2",
    "RecoveryCoordinatorV2",
    "GovernanceV2",
    "GovernanceExecutorV2",
  ];
  return required.every((name) => {
    const value = contracts[name];
    return typeof value === "string" && value.startsWith("0x") && value.length === 42;
  });
}

function eq(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}

module.exports = {
  MODULE_OWNABLE_CONTRACTS,
  OWNERSHIP_TRANSFER_SEQUENCE,
  loadManifest,
  resolveOwnershipTargets,
  getExpectedOwner,
  readOwner,
  validateImmutableLinks,
  validateOwnershipState,
  manifestIsDeployed,
};
