import { Router } from 'express';
const ticketsRouter = Router();
import ticketsController from '../controllers/tickets.js';
import { protect, restrictTo } from '../middleware/auth.js';

// Admin routes
ticketsRouter.get('/', protect, restrictTo('admin'), ticketsController.getAllTickets);
ticketsRouter.put(
  '/:ticketId/status',
  protect,
  restrictTo('admin'),
  ticketsController.updateTicketStatus,
);
ticketsRouter.delete('/:ticketId', protect, restrictTo('admin'), ticketsController.deleteTicket);

export default ticketsRouter;
