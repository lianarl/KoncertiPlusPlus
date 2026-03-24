import { Router } from 'express';
const blockchainRouter = Router();
import blockchainController from '../controllers/blockchainController.js';
import { protect } from '../middleware/auth.js';

// POST /api/blockchain/verify-transaction - verificira blockchain transakcijo in ustvari ticket
blockchainRouter.post('/verify-transaction', protect, blockchainController.verifyTransaction);

// GET /api/blockchain/contract-info - vrne contract address in ABI za frontend
blockchainRouter.get('/contract-info', blockchainController.getContractInfo);

// GET /api/blockchain/eth-price - vrne trenutno ceno ETH v EUR
blockchainRouter.get('/eth-price', blockchainController.getEthPrice);

// POST /api/blockchain/withdraw - admin dvigne sredstva iz contracta
blockchainRouter.post('/withdraw', protect, blockchainController.withdrawFunds);

// GET /api/blockchain/contract-balance - vrne trenutno balanco contracta
blockchainRouter.get('/contract-balance', protect, blockchainController.getContractBalance);

export default blockchainRouter;
