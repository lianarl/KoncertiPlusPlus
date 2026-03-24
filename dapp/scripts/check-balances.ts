/**
 * 🔍 Check wallet balances script
 *
 * Preveri balance vseh pomembnih wallet-ov:
 * - Admin (Owner) wallet
 * - Contract balance
 * - Test buyer wallet
 *
 * Usage:
 * npx hardhat run scripts/check-balances.ts --network hardhatMainnet
 */

import { network } from 'hardhat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { ethers } = await network.connect();

  console.log('\n💰 Checking wallet balances...\n');

  // Get accounts
  const [admin, buyer1, buyer2] = await ethers.getSigners();

  // Load contract address
  let contractAddress = null;
  try {
    const deploymentPath = path.join(__dirname, '../deployments/TicketPurchase-localhost.json');
    if (fs.existsSync(deploymentPath)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
      contractAddress = deployment.contractAddress;
    }
  } catch (error) {
    console.log(' Contract not deployed yet');
  }

  // Admin (Owner) balance
  const adminBalance = await ethers.provider.getBalance(admin.address);
  console.log(' Admin (Owner) Wallet:');
  console.log('   Address:', admin.address);
  console.log('   Balance:', ethers.formatEther(adminBalance), 'ETH');
  console.log('   Expected: ~10000 ETH (minus deployment + gas)\n');

  // Contract balance
  if (contractAddress) {
    const contractBalance = await ethers.provider.getBalance(contractAddress);
    console.log(' Smart Contract:');
    console.log('   Address:', contractAddress);
    console.log('   Balance:', ethers.formatEther(contractBalance), 'ETH');
    console.log('   Expected: Sum of all ticket purchases\n');
  } else {
    console.log(' Smart Contract: Not deployed\n');
  }

  // Test buyer wallets
  const buyer1Balance = await ethers.provider.getBalance(buyer1.address);
  console.log(' Test Buyer #1:');
  console.log('   Address:', buyer1.address);
  console.log('   Balance:', ethers.formatEther(buyer1Balance), 'ETH');
  console.log('   Expected: ~10000 ETH (minus purchases + gas)\n');

  const buyer2Balance = await ethers.provider.getBalance(buyer2.address);
  console.log(' Test Buyer #2:');
  console.log('   Address:', buyer2.address);
  console.log('   Balance:', ethers.formatEther(buyer2Balance), 'ETH');
  console.log('   Expected: ~10000 ETH (minus purchases + gas)\n');

  // Summary
  console.log('='.repeat(60));
  console.log(' SUMMARY');
  console.log('='.repeat(60));

  const totalWallets = adminBalance + buyer1Balance + buyer2Balance;
  const totalWithContract = contractAddress
    ? totalWallets + (await ethers.provider.getBalance(contractAddress))
    : totalWallets;

  console.log('Total in wallets:', ethers.formatEther(totalWallets), 'ETH');
  if (contractAddress) {
    console.log('Total + contract:', ethers.formatEther(totalWithContract), 'ETH');
  }
  console.log('Expected total:', '30000 ETH (3 accounts × 10000 ETH)');
  console.log('\n Tip: Razlika je zaradi gas fees za transakcije\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(' Error:', error);
    process.exit(1);
  });
