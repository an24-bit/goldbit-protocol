const { ethers, network } = require("hardhat");
const {
  loadManifest,
  resolveOwnershipTargets,
  validateImmutableLinks,
  validateOwnershipState,
  manifestIsDeployed,
} = require("../lib/v2-ownership");

const NETWORK_KEY = process.env.DEPLOYMENT_NETWORK_KEY || "sepolia-v2";
const PHASE = (process.env.OWNERSHIP_PHASE || "post").toLowerCase();

/**
 * Validates Ownable targets and immutable cross-links for the V2 stack.
 *
 * OWNERSHIP_PHASE:
 *   pre  — deployer owns operational modules (post-deploy, pre-migration)
 *   post — multisigs + GovernanceExecutorV2 own respective contracts (default)
 */
async function main() {
  const manifestPath = process.env.MANIFEST_PATH || null;
  const { manifest, contracts, filePath } = loadManifest(NETWORK_KEY, manifestPath);

  console.log("Goldbit V2 ownership validation");
  console.log("Network:", network.name);
  console.log("Manifest:", filePath);
  console.log("Phase:", PHASE);
  console.log("---");

  if (!manifestIsDeployed(contracts)) {
    console.log("STATUS: NOT_DEPLOYED");
    console.log("");
    console.log("Manifest contains template/null addresses. Framework checks:");
    printFrameworkReadiness(manifest);
    process.exitCode = 2;
    return;
  }

  if (PHASE !== "pre" && PHASE !== "post") {
    throw new Error(`OWNERSHIP_PHASE must be "pre" or "post" (got "${PHASE}")`);
  }

  const targets = resolveOwnershipTargets(manifest);
  const deployer = manifest.deployer;

  if (PHASE === "post") {
    if (!targets.guardianMultisig) {
      throw new Error("GUARDIAN_MULTISIG_ADDRESS required for post-migration validation.");
    }
    if (!targets.governanceMultisig) {
      throw new Error("GOVERNANCE_MULTISIG_ADDRESS required for post-migration validation.");
    }
    if (!targets.governanceExecutor) {
      throw new Error("GovernanceExecutorV2 address required for post-migration validation.");
    }
  }

  const ownershipChecks = await validateOwnershipState({
    contracts,
    phase: PHASE,
    targets,
    deployer,
  });
  const linkChecks = await validateImmutableLinks(contracts);

  const allChecks = [...ownershipChecks, ...linkChecks];
  const failed = allChecks.filter((check) => !check.ok);

  printCheckTable("Ownership", ownershipChecks);
  printCheckTable("Immutable links", linkChecks);

  console.log("---");
  if (failed.length === 0) {
    console.log(`VALIDATION: PASSED (${PHASE}-migration)`);
    printFrameworkReadiness(manifest);
    return;
  }

  console.log(`VALIDATION: FAILED — ${failed.length} check(s)`);
  for (const check of failed) {
    console.log(`  - ${check.name}: ${check.detail}`);
  }
  process.exitCode = 1;
}

function printCheckTable(title, checks) {
  console.log(`## ${title}`);
  console.log("");
  for (const check of checks) {
    console.log(`[${check.ok ? "PASS" : "FAIL"}] ${check.name}: ${check.detail}`);
  }
  console.log("");
}

function printFrameworkReadiness(manifest) {
  const items = [
    ["Deploy script", "scripts/deploy/deploy-sepolia-v2.js", true],
    ["Ownership transfer script", "scripts/ownership/transfer-ownership-v2.js", true],
    ["Ownership validator", "scripts/validation/validate-ownership-v2.js", true],
    ["Addresses manifest", "deployments/sepolia-v2/addresses.json", !!manifest],
    ["Feeds manifest template", "deployments/sepolia-v2/feeds.manifest.json", true],
    ["Sepolia deployment", manifest.deployedAt ? "deployed" : "pending", !!manifest.deployedAt],
    [
      "Ownership migration",
      manifest.ownershipStatus === "migrated" ? "migrated" : "pending",
      manifest.ownershipStatus === "migrated",
    ],
    ["Guardian multisig configured", manifest.guardianMultisig || process.env.GUARDIAN_MULTISIG_ADDRESS, false],
    ["Governance multisig configured", manifest.governanceMultisig || process.env.GOVERNANCE_MULTISIG_ADDRESS, false],
    ["Oracle feeds populated", "template only", false],
  ];

  console.log("## Deployment readiness");
  console.log("");
  for (const [label, value, ready] of items) {
    const status = ready ? "READY" : value ? "PARTIAL" : "PENDING";
    console.log(`- ${label}: ${value || "—"} [${status}]`);
  }
}

main().catch((error) => {
  console.error("Ownership validation failed:", error);
  process.exitCode = 1;
});
