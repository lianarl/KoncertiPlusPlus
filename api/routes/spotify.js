import { Router } from 'express';
const spotifyRouter = Router();
import spotifyController from '../controllers/spotify.js';
import { protect, restrictTo } from '../middleware/auth.js';

spotifyRouter.get('/auth', protect, spotifyController.getAuthUrl);
spotifyRouter.post('/callback', protect, spotifyController.handleCallback);
spotifyRouter.delete('/disconnect', protect, spotifyController.disconnectSpotify);
spotifyRouter.get('/recommendations', protect, spotifyController.getRecommendedArtists);
spotifyRouter.get('/data', protect, spotifyController.getSpotifyData);

export default spotifyRouter;
