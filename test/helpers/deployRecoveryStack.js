const { ethers } = require("hardhat");

/**
 * Deploys RulesEngineV2 and RecoveryCoordinatorV2 with CREATE-address prediction
 * to satisfy reciprocal immutable dependencies.
 */
async function deployRulesEngineWithCoordinator(oracleAddress, emergencyAddress, deployer) {
  const from = deployer.address;
  const nonce = await deployer.getNonce();
  const coordinatorAddress = ethers.getCreateAddress({ from, nonce: nonce + 1 });

  const RulesEngineV2 = await ethers.getContractFactory("RulesEngineV2");
  const rules = await RulesEngineV2.deploy(oracleAddress, emergencyAddress, coordinatorAddress);

  const RecoveryCoordinatorV2 = await ethers.getContractFactory("RecoveryCoordinatorV2");
  const coordinator = await RecoveryCoordinatorV2.deploy(
    await rules.getAddress(),
    oracleAddress,
    emergencyAddress
  );

  return { rules, coordinator };
}

module.exports = {
  deployRulesEngineWithCoordinator,
};
