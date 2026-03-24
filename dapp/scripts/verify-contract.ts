/**
 * 🔍 Verify contract deployment
 *
 * Preveri da je contract res deployat na blockchain
 * in da ni samo v JSON file-u
 *
 * Usage:
 * npx hardhat run scripts/verify-contract.ts --network hardhatMainnet
 */

import { network } from 'hardhat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { ethers } = await network.connect();

  console.log('\n🔍 Verifying contract deployment...\n');

  // Load contract address from JSON
  let contractAddress = null;
  try {
    const deploymentPath = path.join(__dirname, '../deployments/TicketPurchase-localhost.json');
    if (!fs.existsSync(deploymentPath)) {
      console.log('Deployment file NOT found!');
      console.log('   Expected:', deploymentPath);
      console.log('\nRun: npm run deploy\n');
      process.exit(1);
    }

    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    contractAddress = deployment.contractAddress;
    console.log('Deployment file found');
    console.log('   Contract address:', contractAddress);
  } catch (error: any) {
    console.log('Error reading deployment file:', error.message);
    process.exit(1);
  }

  // Check if contract exists on blockchain
  console.log('\n🔎 Checking blockchain...');

  try {
    const code = await ethers.provider.getCode(contractAddress);

    if (code === '0x') {
      console.log('CONTRACT NOT ON BLOCKCHAIN!');
      console.log('   Address:', contractAddress);
      console.log('   Code:', code, '(empty)');
      console.log('\n This means:');
      console.log('   1. Hardhat node is not running, OR');
      console.log('   2. Node was restarted and contract was not redeployed, OR');
      console.log('   3. Contract was never deployed to running node');
      console.log('\n Solution:');
      console.log('   Terminal 1: npm run node     (keep it running)');
      console.log('   Terminal 2: npm run deploy   (deploy to running node)');
      console.log('\n');
      process.exit(1);
    }

    console.log(' Contract EXISTS on blockchain!');
    console.log('   Code length:', code.length, 'characters');
    console.log('   Bytecode preview:', code.substring(0, 66) + '...');

    // Try to call a view function
    console.log('\n Testing contract call...');

    const artifactPath = path.join(
      __dirname,
      '../artifacts/contracts/TicketPurchase.sol/TicketPurchase.json',
    );
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const abi = artifact.abi;

    const contract = new ethers.Contract(contractAddress, abi, ethers.provider);

    const owner = await contract.owner();
    console.log(' Contract call successful!');
    console.log('   Owner:', owner);

    const balance = await contract.getContractBalance();
    console.log('   Balance:', ethers.formatEther(balance), 'ETH');

    const ticketCounter = await contract.ticketCounter();
    console.log('   Tickets sold:', ticketCounter.toString());

    console.log('\n' + '='.repeat(60));
    console.log(' CONTRACT IS FULLY OPERATIONAL!');
    console.log('='.repeat(60));
    console.log('\n You can now:');
    console.log('   1. Start backend: npm start');
    console.log('   2. Test purchases in frontend');
    console.log('   3. Test admin withdraw');
    console.log('\n');
  } catch (error) {
    console.log(' Error checking contract:');
    console.log('\n  Possible causes:');
    console.log('   1. Hardhat node not running');
    console.log('   2. Wrong network configured');
    console.log('   3. Connection refused to http://127.0.0.1:8545');
    console.log('\nCheck that Hardhat node is running:');
    console.log('   npm run node');
    console.log('\n');
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(' Verification failed:', error);
    process.exit(1);
  });
