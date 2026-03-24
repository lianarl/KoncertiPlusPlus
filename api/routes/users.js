import { Router } from 'express';
const usersRouter = Router();
import usersController from '../controllers/users.js';
import { protect, restrictTo } from '../middleware/auth.js';

usersRouter.get('/', protect, restrictTo('admin'), usersController.getAllUsers);
usersRouter.put('/:userId/status', protect, restrictTo('admin'), usersController.updateUserStatus);
usersRouter.delete('/:userId', protect, restrictTo('admin'), usersController.deleteUser);

usersRouter.get('/me', protect, usersController.getUserProfile);
usersRouter.put('/me', protect, usersController.updateUserProfile);
usersRouter.put('/me/wallet', protect, usersController.updateBlockchainWallet);
usersRouter.put('/me/:artistId', protect, usersController.addFavoriteArtist);
usersRouter.delete('/me/:artistId', protect, usersController.removeFavoriteArtist);

export default usersRouter;
