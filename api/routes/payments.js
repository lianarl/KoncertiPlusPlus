import express from 'express';
import {
  createCheckoutSession,
  cancelOrder,
  stripeWebhook,
  getOrderBySessionId, // <-- MANJKA
} from '../controllers/paymentsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/checkout', protect, createCheckoutSession);
router.post('/orders/:orderId/cancel', protect, cancelOrder);

// webhook mora dobiti RAW body (Buffer)
router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

// success page fetch
router.get('/sessions/:sessionId', protect, getOrderBySessionId);

export default router;
