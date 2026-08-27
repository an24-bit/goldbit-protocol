const path = require("path");

const REPO_ROOT = path.join(__dirname, "..", "..");

function getManifestPath(networkKey = "sepolia-v2") {
  return path.join(REPO_ROOT, "deployments", networkKey, "addresses.json");
}

function getDeploymentsDir(networkKey = "sepolia-v2") {
  return path.join(REPO_ROOT, "deployments", networkKey);
}

function getOwnershipReportPath(networkKey = "sepolia-v2") {
  return path.join(getDeploymentsDir(networkKey), "ownership-transfer-report.md");
}

module.exports = {
  REPO_ROOT,
  getManifestPath,
  getDeploymentsDir,
  getOwnershipReportPath,
};
