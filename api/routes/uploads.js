import { Router } from 'express';
import uploadsController from '../controllers/uploads.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { uploadArtist, uploadConcert, uploadUser } from '../middleware/uploads.js';

const uploadsRouter = Router();

// Upload artist image (samo admin)
uploadsRouter.post(
  '/artist/:artistId',
  protect,
  restrictTo('admin'),
  uploadArtist.single('image'),
  uploadsController.uploadArtistImage,
);

// Upload concert image (samo admin)
uploadsRouter.post(
  '/concert/:concertId',
  protect,
  restrictTo('admin'),
  uploadConcert.single('image'),
  uploadsController.uploadConcertImage,
);

// Upload user profile image (user ali admin)
uploadsRouter.post(
  '/user',
  protect,
  uploadUser.single('image'),
  uploadsController.uploadUserProfileImage,
);

export default uploadsRouter;
