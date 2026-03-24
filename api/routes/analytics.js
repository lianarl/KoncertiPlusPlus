import express from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import analyticsController from '../controllers/analytics.js';

const analyticsRouter = express.Router();

analyticsRouter.get(
  '/cumulative',
  protect,
  restrictTo('admin'),
  analyticsController.getCumulativeAnalytics,
);
analyticsRouter.get(
  '/:timeframe',
  protect,
  restrictTo('admin'),
  analyticsController.getTimeframeAnalytics,
);

export default analyticsRouter;
