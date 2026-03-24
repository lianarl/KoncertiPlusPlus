/**
 * 🚀 Deploy script za TicketPurchase smart contract
 *
 * Ta script:
 * 1. Deploya contract na Hardhat node
 * 2. Izvozi contract address in ABI v JSON
 * 3. Shrani deployment info v api/ folder za backend
 *
 * Usage:
 * npx hardhat run scripts/deploy-and-export.ts --network hardhatMainnet
 */

import { network } from 'hardhat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { ethers } = await network.connect();

  console.log('\n Deploying TicketPurchase smart contract...\n');

  // Get deployer (Account #0 - Admin)
  const [deployer] = await ethers.getSigners();
  console.log(' Deploying with account:', deployer.address);

  const balanceBefore = await ethers.provider.getBalance(deployer.address);
  console.log(' Account balance:', ethers.formatEther(balanceBefore), 'ETH\n');

  // Deploy contract
  const TicketPurchase = await ethers.getContractFactory('TicketPurchase');
  const ticketPurchase = await TicketPurchase.deploy();

  await ticketPurchase.waitForDeployment();
  const contractAddress = await ticketPurchase.getAddress();

  console.log(' TicketPurchase deployed to:', contractAddress);

  // Get deployment cost
  const balanceAfter = await ethers.provider.getBalance(deployer.address);
  const cost = balanceBefore - balanceAfter;
  console.log(' Deployment cost:', ethers.formatEther(cost), 'ETH');
  console.log(' Admin balance after deployment:', ethers.formatEther(balanceAfter), 'ETH\n');

  // Verify owner
  const owner = await ticketPurchase.owner();
  console.log(' Contract owner:', owner);
  console.log(' Owner matches deployer:', owner === deployer.address, '\n');

  // ========================================
  // EXPORT CONTRACT INFO FOR BACKEND
  // ========================================

  // Get contract ABI
  const artifactPath = path.join(
    __dirname,
    '../artifacts/contracts/TicketPurchase.sol/TicketPurchase.json',
  );
  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const abi = artifact.abi;

  // Prepare deployment info
  const networkInfo = await ethers.provider.getNetwork();
  const networkName = 'localhost';

  const deploymentInfo = {
    contractName: 'TicketPurchase',
    contractAddress: contractAddress,
    deployer: deployer.address,
    network: networkName,
    chainId: networkInfo.chainId.toString(),
    deployedAt: new Date().toISOString(),
    abi: abi,
  };

  // Create deployments folder if not exists
  const deploymentsDir = path.join(__dirname, '../deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save to dapp/deployments folder
  const dappDeploymentPath = path.join(deploymentsDir, `TicketPurchase-${networkName}.json`);
  fs.writeFileSync(dappDeploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(' Deployment info saved to:', dappDeploymentPath);

  // ========================================
  // COPY TO API FOLDER FOR BACKEND
  // ========================================

  const apiDeploymentsDir = path.join(__dirname, '../../api/deployments');
  if (!fs.existsSync(apiDeploymentsDir)) {
    fs.mkdirSync(apiDeploymentsDir, { recursive: true });
  }

  const apiDeploymentPath = path.join(apiDeploymentsDir, `TicketPurchase-${networkName}.json`);
  fs.writeFileSync(apiDeploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(' Deployment info copied to:', apiDeploymentPath);

  // ========================================
  // CREATE FRONTEND CONFIG
  // ========================================

  const frontendConfig = {
    contractAddress: contractAddress,
    networkName: networkName,
    chainId: networkInfo.chainId.toString(),
    rpcUrl: 'http://127.0.0.1:8545',
  };

  const frontendConfigPath = path.join(deploymentsDir, 'frontend-config.json');
  fs.writeFileSync(frontendConfigPath, JSON.stringify(frontendConfig, null, 2));
  console.log(' Frontend config saved to:', frontendConfigPath);

  // ========================================
  // INSTRUCTIONS
  // ========================================

  console.log('\n' + '='.repeat(60));
  console.log(' DEPLOYMENT SUCCESSFUL!');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(' Deployment failed:', error);
    process.exit(1);
  });
