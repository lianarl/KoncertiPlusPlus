import { Router } from 'express';
const orderRouter = Router();
import orderController from '../controllers/orders.js';
import { protect, restrictTo } from '../middleware/auth.js';

// Admin routes
orderRouter.get('/', protect, restrictTo('admin'), orderController.getAllOrders);
orderRouter.put(
  '/:orderId/status',
  protect,
  restrictTo('admin'),
  orderController.updateOrderStatus,
);
orderRouter.delete('/:orderId', protect, restrictTo('admin'), orderController.deleteOrder);

export default orderRouter;
