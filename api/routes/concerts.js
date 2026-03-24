import { Router } from 'express';
import {
  createConcert,
  getAllConcerts,
  getConcertById,
  updateConcert,
  deleteConcert,
} from '../controllers/concertsController.js';
import { uploadConcertImage } from '../middleware/uploads.js';
import { protect, restrictTo } from '../middleware/auth.js';

const concertsRouter = Router();

// Public routes
concertsRouter.get('/', getAllConcerts);
concertsRouter.get('/:id', getConcertById);

// Protected routes (admin only)
concertsRouter.post('/', protect, restrictTo('admin'), uploadConcertImage('image'), createConcert);
concertsRouter.put('/:id', protect, restrictTo('admin'), updateConcert);
concertsRouter.delete('/:id', protect, restrictTo('admin'), deleteConcert);

export default concertsRouter;
