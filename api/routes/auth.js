import express from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// POST /api/auth/register
router.post('/register', authController.register);

// POST /api/auth/login
router.post('/login', authController.login);

// POST /api/auth/logout
router.post('/logout', authController.logout);

// GET /api/auth/verify-email -> Email verification
router.get('/verify-email', authController.verifyEmail);

// POST /api/auth/forgot-password -> Request password reset
router.post('/forgot-password', authController.forgotPassword);

// POST /api/auth/reset-password -> Reset password with token
router.post('/reset-password', authController.resetPassword);

// POST /api/auth/resend-verification -> Resend verification email
router.post('/resend-verification', authController.resendVerificationEmail);

// GET /api/auth/me -> Protected route (zahteva JWT token)
router.get('/me', protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;
