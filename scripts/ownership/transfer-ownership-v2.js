const fs = require("fs");
const { ethers, network } = require("hardhat");
const {
  OWNERSHIP_TRANSFER_SEQUENCE,
  loadManifest,
  resolveOwnershipTargets,
  readOwner,
  manifestIsDeployed,
} = require("../lib/v2-ownership");
const { getOwnershipReportPath } = require("../lib/v2-paths");

const NETWORK_KEY = process.env.DEPLOYMENT_NETWORK_KEY || "sepolia-v2";
const DRY_RUN = process.env.DRY_RUN === "true" || process.argv.includes("--dry-run");

/**
 * Transfers Ownable admin from deployer to multisigs / GovernanceExecutorV2.
 *
 * Required env:
 *   GUARDIAN_MULTISIG_ADDRESS
 *   GOVERNANCE_MULTISIG_ADDRESS
 *
 * Optional:
 *   DRY_RUN=true  — preview transfers without sending transactions
 *   MANIFEST_PATH — override deployments/sepolia-v2/addresses.json
 */
async function main() {
  if (network.name !== "sepolia" && network.name !== "hardhat") {
    console.warn(
      `Warning: expected sepolia network for production migration (got "${network.name}").`
    );
  }

  const manifestPath = process.env.MANIFEST_PATH || null;
  const { manifest, contracts, filePath } = loadManifest(NETWORK_KEY, manifestPath);

  if (!manifestIsDeployed(contracts)) {
    throw new Error(
      `Manifest at ${filePath} is not fully deployed. Run deploy-sepolia-v2.js first.`
    );
  }

  const targets = resolveOwnershipTargets(manifest);
  if (!targets.guardianMultisig) {
    throw new Error("GUARDIAN_MULTISIG_ADDRESS (or manifest.guardianMultisig) is required.");
  }
  if (!targets.governanceMultisig) {
    throw new Error("GOVERNANCE_MULTISIG_ADDRESS (or manifest.governanceMultisig) is required.");
  }
  if (!targets.governanceExecutor) {
    throw new Error("GovernanceExecutorV2 address missing from manifest.");
  }

  const [signer] = await ethers.getSigners();
  const generatedAt = new Date().toISOString();
  const steps = [];

  console.log("Goldbit V2 ownership migration");
  console.log("Network:", network.name);
  console.log("Manifest:", filePath);
  console.log("Signer:", signer.address);
  console.log("Guardian multisig:", targets.guardianMultisig);
  console.log("Governance multisig:", targets.governanceMultisig);
  console.log("Governance executor:", targets.governanceExecutor);
  console.log("Dry run:", DRY_RUN);
  console.log("---");

  for (const step of OWNERSHIP_TRANSFER_SEQUENCE) {
    const contractAddress = contracts[step.contract];
    const newOwner = resolveStepTarget(step, targets);
    const currentOwner = await readOwner(contractAddress);

    if (!eq(currentOwner, signer.address)) {
      throw new Error(
        `${step.contract}: signer ${signer.address} is not current owner (${currentOwner}). ` +
          "Use the deployer key or complete partial migration manually."
      );
    }

    if (eq(currentOwner, newOwner)) {
      console.log(`SKIP ${step.contract} — already owned by ${newOwner}`);
      steps.push({
        contract: step.contract,
        from: currentOwner,
        to: newOwner,
        targetLabel: step.label,
        status: "SKIPPED",
        txHash: null,
      });
      continue;
    }

    console.log(`TRANSFER ${step.contract} -> ${step.label} (${newOwner})`);

    let txHash = null;
    if (!DRY_RUN) {
      const contract = await ethers.getContractAt(
        ["function transferOwnership(address newOwner) external"],
        contractAddress
      );
      const tx = await contract.transferOwnership(newOwner);
      const receipt = await tx.wait();
      txHash = receipt.hash;
    }

    steps.push({
      contract: step.contract,
      from: currentOwner,
      to: newOwner,
      targetLabel: step.label,
      status: DRY_RUN ? "DRY_RUN" : "SUCCESS",
      txHash,
    });
  }

  if (!DRY_RUN) {
    manifest.ownershipStatus = "migrated";
    manifest.ownershipMigratedAt = generatedAt;
    manifest.guardianMultisig = targets.guardianMultisig;
    manifest.governanceMultisig = targets.governanceMultisig;
    fs.writeFileSync(filePath, JSON.stringify(manifest, null, 2) + "\n");
  }

  const reportPath = getOwnershipReportPath(NETWORK_KEY);
  const report = buildReport({
    network: network.name,
    manifestPath: filePath,
    generatedAt,
    dryRun: DRY_RUN,
    targets,
    steps,
  });
  fs.writeFileSync(reportPath, report);

  console.log("---");
  console.log(DRY_RUN ? "Dry run complete." : "Ownership migration complete.");
  console.log("Saved:", reportPath);
}

function resolveStepTarget(step, targets) {
  if (step.targetKey === "guardianMultisig") {
    return targets.guardianMultisig;
  }
  if (step.targetKey === "governanceMultisig") {
    return targets.governanceMultisig;
  }
  if (step.targetKey === "governanceExecutor") {
    return targets.governanceExecutor;
  }
  throw new Error(`Unknown target key: ${step.targetKey}`);
}

function eq(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}

function buildReport({ network, manifestPath, generatedAt, dryRun, targets, steps }) {
  const lines = [
    "# Goldbit V2 Ownership Transfer Report",
    "",
    "| Field | Value |",
    "|-------|-------|",
    `| Generated | ${generatedAt} |`,
    `| Network | ${network} |`,
    `| Manifest | ${manifestPath} |`,
    `| Mode | ${dryRun ? "DRY_RUN" : "LIVE"} |`,
    `| Guardian Multisig | \`${targets.guardianMultisig}\` |`,
    `| Governance Multisig | \`${targets.governanceMultisig}\` |`,
    `| Governance Executor | \`${targets.governanceExecutor}\` |`,
    "",
    "## Transfer sequence",
    "",
    "| # | Contract | From | To | Target | Status | Tx |",
    "|---|----------|------|----|--------|--------|-----|",
  ];

  steps.forEach((step, index) => {
    lines.push(
      `| ${index + 1} | ${step.contract} | \`${step.from}\` | \`${step.to}\` | ${step.targetLabel} | ${step.status} | ${step.txHash ? `\`${step.txHash}\`` : "—"} |`
    );
  });

  lines.push(
    "",
    "## Target ownership model",
    "",
    "| Contract | Owner after migration |",
    "|----------|----------------------|",
    "| EmergencyController | Guardian Multisig |",
    "| GovernanceV2 | Governance Multisig |",
    "| OracleManagerV2 | GovernanceExecutorV2 |",
    "| RulesEngineV2 | GovernanceExecutorV2 |",
    "| AllocationEngineV2 | GovernanceExecutorV2 |",
    "| TreasuryManagerV2 | GovernanceExecutorV2 |",
    "| RewardsManagerV2 | GovernanceExecutorV2 |",
    "",
    "## Notes",
    "",
    "- `RecoveryCoordinatorV2` and `GovernanceExecutorV2` are not Ownable; no transfer required.",
    "- `GoldbitToken` ownership is outside this migration sequence.",
    dryRun
      ? "- This report was generated in dry-run mode; no on-chain state was changed."
      : "- Run `npm run validate:ownership-v2` to confirm post-migration state.",
    ""
  );

  return lines.join("\n");
}

main().catch((error) => {
  console.error("Ownership migration failed:", error);
  process.exitCode = 1;
});
