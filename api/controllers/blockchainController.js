import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ethers } from 'ethers';
import Ticket from '../models/tickets.js';
import Concert from '../models/concerts.js';
import Order from '../models/order.js';
import User from '../models/users.js';
import ethConversionService from '../services/ethConversion.js';
import analyticsService from '../services/analytics.js';
import { sendPaymentStatusEmail } from '../utils/email.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Naloži contract deployment info
let contractAddress = null;
let contractABI = null;

try {
  const deploymentPath = path.join(
    __dirname,
    '../../dapp/deployments/TicketPurchase-localhost.json',
  );
  if (fs.existsSync(deploymentPath)) {
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    contractAddress = deployment.contractAddress;
    contractABI = deployment.abi;
    console.log('Contract loaded:', contractAddress);
  } else {
    console.warn('Contract deployment file not found');
  }
} catch (error) {
  console.error('Error loading contract:', error);
}

// Ustvari ethers provider za branje blockchain podatkov
// Docker: http://host.docker.internal:8545 (connecta na host Hardhat node)
// Lokalno: http://127.0.0.1:8545
const HARDHAT_RPC_URL = process.env.HARDHAT_RPC_URL || 'http://127.0.0.1:8545';
const provider = new ethers.JsonRpcProvider(HARDHAT_RPC_URL);
console.log('Blockchain provider:', HARDHAT_RPC_URL);

/**
 * @openapi
 * /blockchain/verify-transaction:
 *  post:
 *   tags: [Blockchain]
 *   security:
 *    - jwt: []
 *   summary: Verify blockchain transaction and create ticket
 *   description: Verifies a blockchain transaction from MetaMask and creates a ticket in MongoDB. Handles loyalty points usage and earning.
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       required:
 *        - txHash
 *        - concertId
 *        - quantity
 *        - ticketType
 *       properties:
 *        txHash:
 *         type: string
 *         description: Ethereum transaction hash from MetaMask
 *         example: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
 *        concertId:
 *         type: string
 *         pattern: '^[a-fA-F\d]{24}$'
 *         description: MongoDB ObjectId of the concert
 *         example: "64b8c3d5e4f77b002f6d5e9b"
 *        quantity:
 *         type: integer
 *         minimum: 1
 *         description: Number of tickets to purchase
 *         example: 2
 *        ticketType:
 *         type: string
 *         pattern: '^[a-fA-F\d]{24}$'
 *         description: ID of ticket type (VIP, Standard, etc.)
 *         example: "64b8c3d5e4f77b002f6d5e9c"
 *        useLoyalty:
 *         type: boolean
 *         description: Whether to use loyalty points
 *         example: true
 *        loyaltyPointsToUse:
 *         type: integer
 *         minimum: 0
 *         description: Number of loyalty points to use (in cents)
 *         example: 500
 *   responses:
 *    '201':
 *     description: Transaction verified and ticket created successfully
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Vstopnica uspešno kupljena s kriptovaluto!"
 *         data:
 *          type: object
 *          properties:
 *           ticket:
 *            type: object
 *           order:
 *            type: object
 *           blockchain:
 *            type: object
 *            properties:
 *             txHash:
 *              type: string
 *             blockNumber:
 *              type: integer
 *             ethAmount:
 *              type: string
 *             eurAmount:
 *              type: string
 *    '400':
 *     description: Bad request - missing parameters, duplicate transaction, or failed transaction
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Manjkajo obvezni parametri."
 *    '403':
 *     description: Forbidden - transaction not from user's wallet
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Transakcija ni bila poslana iz vaše denarnice."
 *    '404':
 *     description: Transaction or concert not found
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Transakcija ni najdena na blockchain-u."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri verificiranju transakcije."
 */

const verifyTransaction = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      txHash,
      concertId,
      quantity,
      ticketType,
      transportOptionId = null,
      useLoyalty,
      loyaltyPointsToUse,
    } = req.body;

    // Validacija parametrov
    if (!txHash || !concertId || !quantity || !ticketType) {
      return res.status(400).json({
        success: false,
        message: 'Manjkajo obvezni parametri.',
      });
    }

    // Preveri če transakcija že obstaja v bazi
    const existingTicket = await Ticket.findOne({
      'paymentDetails.blockchainTxHash': txHash,
    });

    if (existingTicket) {
      return res.status(400).json({
        success: false,
        message: 'Ta transakcija je že bila procesirana.',
      });
    }

    // Pridobi podatke o transakciji iz blockchain-a
    console.log('Fetching transaction:', txHash);
    const transaction = await provider.getTransaction(txHash);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transakcija ni najdena na blockchain-u.',
      });
    }

    // Preveri status transakcije
    const receipt = await provider.getTransactionReceipt(txHash);

    if (!receipt || receipt.status !== 1) {
      return res.status(400).json({
        success: false,
        message: 'Transakcija ni bila uspešna.',
      });
    }

    // Preveri če je transakcija poslana na pravi contract
    if (transaction.to.toLowerCase() !== contractAddress.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Transakcija ni poslana na pravilni contract.',
      });
    }

    // Preveri ali je uporabnik sender transakcije
    const user = await User.findById(userId);
    if (
      !user.blockchainWallet ||
      transaction.from.toLowerCase() !== user.blockchainWallet.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Transakcija ni bila poslana iz vaše denarnice.',
      });
    }

    // Pridobi koncert
    const concert = await Concert.findById(concertId).populate('artists');
    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni najden.',
      });
    }

    console.log('Concert ticketTypes:', concert.ticketTypes);
    console.log('Looking for ticketType ID:', ticketType);

    // Najdi ticketType objekt v concert.ticketTypes array
    const ticketTypeObj = (concert.ticketTypes || []).find(
      (t) => String(t._id) === String(ticketType),
    );

    if (!ticketTypeObj) {
      console.log(
        'Ticket type not found. Available IDs:',
        concert.ticketTypes.map((t) => String(t._id)),
      );
      return res.status(404).json({
        success: false,
        message: 'Tip vstopnice ni najden.',
      });
    }

    console.log('Found ticketType:', ticketTypeObj);

    // Transport handling (optional)
    let transportOption = null;
    let transportUnitAmount = 0;

    if (transportOptionId) {
      transportOption = (concert.transportOptions || []).find(
        (t) => String(t._id) === String(transportOptionId),
      );

      if (!transportOption) {
        return res.status(404).json({
          success: false,
          message: 'Izbran prevoz ne obstaja.',
        });
      }

      transportUnitAmount = Math.round(Number(transportOption.price) * 100);
      if (!Number.isFinite(transportUnitAmount) || transportUnitAmount < 0) {
        return res.status(500).json({
          success: false,
          message: 'Neveljavna cena prevoza v bazi.',
        });
      }
    }

    // Izračunaj ETH → EUR vrednost
    const ethAmount = Number(ethers.formatEther(transaction.value)); // Wei to ETH
    const eurAmount = await ethConversionService.convertEthToEur(ethAmount);

    // Calculate expected price from database (ticket + optional transport)
    const ticketUnitAmount = Math.round(ticketTypeObj.price * 100);
    const expectedTotalPrice = ((ticketUnitAmount + transportUnitAmount) / 100) * quantity;
    const grossCents = (ticketUnitAmount + transportUnitAmount) * quantity;

    // Loyalty points handling
    let pointsUsed = 0;
    if (useLoyalty && loyaltyPointsToUse > 0) {
      const userDoc = await User.findById(userId).select('loyaltyPoints');
      const available = Number(userDoc?.loyaltyPoints || 0);

      // Clamp points to available and max usable (leave min 50 cents)
      const maxUsable = Math.max(0, grossCents - 50); // MIN_PAYABLE_CENTS
      pointsUsed = Math.min(loyaltyPointsToUse, available, maxUsable);

      if (pointsUsed > 0) {
        // Deduct loyalty points from user
        await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: -pointsUsed } });
        console.log(`Deducted ${pointsUsed} loyalty points from user`);
      }
    }

    // Calculate points earned (1 point per 1€ actually paid)
    const paidCents = Math.max(0, grossCents - pointsUsed);
    const pointsEarned = Math.floor(paidCents / 100);

    // Add earned points to user
    if (pointsEarned > 0) {
      await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: pointsEarned } });
      console.log(`Awarded ${pointsEarned} loyalty points to user`);
    }

    // Ustvari Order
    const order = await Order.create({
      user: userId,
      concert: concertId,
      ticketTypeId: ticketType,
      transportOptionId: transportOptionId || null,
      quantity: quantity,
      unitAmount: ticketUnitAmount, // Store in cents
      transportUnitAmount: transportUnitAmount, // 0 if no transport
      currency: 'eur',
      status: 'paid',
      paidAt: new Date(),
      blockchainTxHash: txHash,
      blockNumber: Number(receipt.blockNumber),
      loyaltyPointsUsed: pointsUsed,
      loyaltyPointsEarned: pointsEarned,
    });

    // Calculate net total price after loyalty discount
    const netTotalPrice = expectedTotalPrice - pointsUsed / 100; // points are in cents

    // Transport details for ticket (if applicable)
    let transportIncluded = false;
    let transportDetails = undefined;

    if (transportOption) {
      transportIncluded = true;

      // Get first boarding stop (default)
      const stops = Array.isArray(transportOption.stops) ? transportOption.stops : [];
      const firstStop = stops.find((s) => s?.order === 1) || stops[0] || null;

      transportDetails = {
        lineName: transportOption.lineName,
        transportPrice: transportOption.price,
        ...(firstStop
          ? {
              boardingStop: {
                city: firstStop.city,
                address: firstStop.address,
                departureTime: firstStop.departureTime,
                order: firstStop.order,
              },
            }
          : {}),
      };
    }

    // Ustvari Ticket
    const ticket = await Ticket.create({
      user: userId,
      concert: concertId,
      order: order._id,
      quantity: quantity,
      totalPrice: netTotalPrice, // Net price after loyalty discount
      ticketIncluded: true,
      ticketDetails: {
        ticketType: ticketTypeObj.type,
        ticketPrice: ticketTypeObj.price,
      },
      transportIncluded,
      ...(transportIncluded ? { transportDetails } : {}),
      status: 'active',
      loyaltyPointsUsed: pointsUsed, // Store in cents (matches validation)
      loyaltyPointsEarned: pointsEarned,
      paymentDetails: {
        paymentMethod: 'blockchain',
        paymentStatus: 'completed',
        transactionId: txHash,
        blockchainTxHash: txHash,
        blockNumber: Number(receipt.blockNumber),
        blockchainVerified: true,
      },
    });

    // Posodobi koncert - zmanjšaj ticketsAvailable
    concert.ticketsAvailable -= quantity;
    await concert.save();

    // Posodobi analytics
    await analyticsService.incrementField('ticketsSold', quantity);
    await analyticsService.incrementField('revenue', expectedTotalPrice);
    await analyticsService.editTopConcertArray(concertId, quantity);
    console.log('Analytics updated: +' + quantity + ' tickets, +€' + expectedTotalPrice);

    // Pošlji email potrditev
    try {
      await sendPaymentStatusEmail({
        to: user.email,
        firstName: user.firstName,
        status: 'paid',
        orderId: order._id.toString(),
        concertTitle: concert.title,
        quantity: quantity,
        totalAmount: eurAmount.toFixed(2),
        currency: 'EUR',
        stripeSessionId: `blockchain:${txHash.substring(0, 20)}...`,
        paidAt: new Date().toISOString(),
      });
      console.log('Confirmation email sent');
    } catch (emailError) {
      console.error('Email error:', emailError);
      // Ne blokiraj transakcije če email ne gre skozi
    }

    res.status(201).json({
      success: true,
      message: 'Vstopnica uspešno kupljena s kriptovaluto!',
      data: {
        ticket: await Ticket.findById(ticket._id).populate('concert'),
        order: order,
        blockchain: {
          txHash: txHash,
          blockNumber: Number(receipt.blockNumber),
          ethAmount: ethAmount.toFixed(6),
          eurAmount: eurAmount.toFixed(2),
        },
      },
    });
  } catch (error) {
    console.error('Error verifying transaction:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri verificiranju transakcije.',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /blockchain/contract-info:
 *  get:
 *   tags: [Blockchain]
 *   summary: Get smart contract information
 *   description: Returns contract address, ABI, chain ID, and RPC URL for frontend MetaMask integration
 *   responses:
 *    '200':
 *     description: Successfully retrieved contract information
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: object
 *          properties:
 *           contractAddress:
 *            type: string
 *            example: "0x5FbDB2315678afecb367f032d93F642f64180aa3"
 *           contractABI:
 *            type: array
 *            items:
 *             type: object
 *           chainId:
 *            type: integer
 *            example: 31337
 *           rpcUrl:
 *            type: string
 *            example: "http://127.0.0.1:8545"
 *    '503':
 *     description: Smart contract not deployed yet
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Smart contract še ni nameščen."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri pridobivanju contract podatkov."
 */
const getContractInfo = async (req, res) => {
  try {
    if (!contractAddress || !contractABI) {
      return res.status(503).json({
        success: false,
        message: 'Smart contract še ni nameščen.',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        contractAddress: contractAddress,
        contractABI: contractABI,
        chainId: 31337, // Hardhat localhost chain ID
        rpcUrl: HARDHAT_RPC_URL,
      },
    });
  } catch (error) {
    console.error('Error getting contract info:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju contract podatkov.',
    });
  }
};

/**
 * @openapi
 * /blockchain/eth-price:
 *  get:
 *   tags: [Blockchain]
 *   summary: Get current ETH price in EUR
 *   description: Returns the current Ethereum price in EUR from CoinGecko API
 *   responses:
 *    '200':
 *     description: Successfully retrieved ETH price
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: object
 *          properties:
 *           ethPrice:
 *            type: number
 *            example: 2658.45
 *           currency:
 *            type: string
 *            example: "EUR"
 *           timestamp:
 *            type: string
 *            format: date-time
 *            example: "2026-01-09T12:34:56.789Z"
 *    '500':
 *     description: Server error or API error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri pridobivanju ETH cene."
 */
const getEthPrice = async (req, res) => {
  try {
    const ethPrice = await ethConversionService.getEthPrice();

    res.status(200).json({
      success: true,
      data: {
        ethPrice: ethPrice,
        currency: 'EUR',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error getting ETH price:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju ETH cene.',
    });
  }
};

/**
 * @openapi
 * /blockchain/withdraw:
 *  post:
 *   tags: [Blockchain]
 *   security:
 *    - jwt: []
 *   summary: Withdraw funds from smart contract (Admin only)
 *   description: Admin can withdraw all funds from the smart contract to their wallet. Requires admin role and matching blockchain wallet.
 *   responses:
 *    '200':
 *     description: Funds successfully withdrawn
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Sredstva uspešno dvignjena!"
 *         data:
 *          type: object
 *          properties:
 *           txHash:
 *            type: string
 *            example: "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890"
 *           blockNumber:
 *            type: integer
 *            example: 12345
 *           contractBalance:
 *            type: string
 *            example: "1000000000000000000"
 *           contractBalanceEth:
 *            type: string
 *            example: "1.000000"
 *           withdrawnTo:
 *            type: string
 *            example: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
 *    '400':
 *     description: Bad request - no funds to withdraw or admin wallet not set
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Contract nima sredstev za dvig."
 *    '403':
 *     description: Forbidden - user is not admin or wallet mismatch
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Samo admin lahko dvigne sredstva."
 *    '503':
 *     description: Smart contract not deployed
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Smart contract še ni nameščen."
 *    '500':
 *     description: Server error or blockchain error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri dvigu sredstev."
 */
const withdrawFunds = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Samo admin lahko dvigne sredstva.',
      });
    }

    if (!contractAddress || !contractABI) {
      return res.status(503).json({
        success: false,
        message: 'Smart contract še ni nameščen.',
      });
    }

    // Check contract balance
    const contractBalance = await provider.getBalance(contractAddress);

    if (contractBalance === 0n) {
      return res.status(400).json({
        success: false,
        message: 'Contract nima sredstev za dvig.',
        data: {
          contractBalance: '0',
          contractBalanceEth: '0',
        },
      });
    }

    // Get admin's blockchain wallet from user profile
    const admin = await User.findById(req.user._id);
    if (!admin.blockchainWallet) {
      return res.status(400).json({
        success: false,
        message: 'Admin nima nastavljene blockchain denarnice.',
      });
    }

    // Owner's private key (Hardhat Account #0)
    // OPOMBA: V produkciji NIKOLI ne shranjuj private key v kodi!
    // Uporabi .env ali hardware wallet
    const OWNER_PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

    const wallet = new ethers.Wallet(OWNER_PRIVATE_KEY, provider);

    // Verify that admin's wallet matches contract owner
    if (admin.blockchainWallet.toLowerCase() !== wallet.address.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Admin wallet se ne ujema z lastnikov contracta.',
      });
    }

    // Create contract instance with wallet
    const contract = new ethers.Contract(contractAddress, contractABI, wallet);

    // Call withdraw function
    console.log('Calling withdraw() on contract...');
    const tx = await contract.withdraw();

    console.log('Withdraw transaction sent:', tx.hash);

    // Wait for confirmation
    const receipt = await tx.wait();

    if (receipt.status !== 1) {
      throw new Error('Withdraw transaction failed');
    }

    const ethAmount = Number(ethers.formatEther(contractBalance));

    res.status(200).json({
      success: true,
      message: 'Sredstva uspešno dvignjena!',
      data: {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        contractBalance: contractBalance.toString(),
        contractBalanceEth: ethAmount.toFixed(6),
        withdrawnTo: admin.blockchainWallet,
      },
    });
  } catch (error) {
    console.error('Error withdrawing funds:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri dvigu sredstev.',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /blockchain/contract-balance:
 *  get:
 *   tags: [Blockchain]
 *   summary: Get smart contract balance
 *   description: Returns the current balance of the smart contract in Wei, ETH, and EUR
 *   responses:
 *    '200':
 *     description: Successfully retrieved contract balance
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: object
 *          properties:
 *           contractAddress:
 *            type: string
 *            example: "0x5FbDB2315678afecb367f032d93F642f64180aa3"
 *           balanceWei:
 *            type: string
 *            example: "1500000000000000000"
 *           balanceEth:
 *            type: string
 *            example: "1.500000"
 *           balanceEur:
 *            type: string
 *            example: "3987.68"
 *    '503':
 *     description: Smart contract not deployed
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Smart contract še ni nameščen."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri pridobivanju balance."
 */
const getContractBalance = async (req, res) => {
  try {
    if (!contractAddress) {
      return res.status(503).json({
        success: false,
        message: 'Smart contract še ni nameščen.',
      });
    }

    const contractBalance = await provider.getBalance(contractAddress);

    const ethAmount = Number(ethers.formatEther(contractBalance));

    // Handle 0 balance case (convertEthToEur expects > 0)
    let eurAmount = 0;
    if (ethAmount > 0) {
      eurAmount = await ethConversionService.convertEthToEur(ethAmount);
    }

    res.status(200).json({
      success: true,
      data: {
        contractAddress: contractAddress,
        balanceWei: contractBalance.toString(),
        balanceEth: ethAmount.toFixed(6),
        balanceEur: eurAmount.toFixed(2),
      },
    });
  } catch (error) {
    console.error('Error getting contract balance:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju balance.',
    });
  }
};

export default {
  verifyTransaction,
  getContractInfo,
  getEthPrice,
  withdrawFunds,
  getContractBalance,
};
