import express from 'express';
import { stripeWebhook } from '../controllers/paymentsController.js';

const router = express.Router();

// ✅ Use the actual payment processing logic from paymentsController
router.post('/stripe', express.raw({ type: 'application/json' }), stripeWebhook);

export default router;
