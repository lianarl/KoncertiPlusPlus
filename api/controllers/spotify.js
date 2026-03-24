import mongoose from 'mongoose';
import User from '../models/users.js';
import Artist from '../models/artists.js';
import Concert from '../models/concerts.js';
import {
  getSpotifyAuthUrl,
  exchangeCodeForToken,
  getSpotifyProfile,
  getUserTopArtists,
  getFollowedArtists,
} from '../services/spotify.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @openapi
 * /spotify/auth:
 *  get:
 *   summary: Get Spotify authorization URL
 *   description: Generate Spotify OAuth URL for user to authorize application
 *   tags: [Spotify]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Successfully generated auth URL
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         authUrl:
 *          type: string
 *          example: "https://accounts.spotify.com/authorize?client_id=..."
 *    '400':
 *     description: Bad Request - invalid timeframe parameter.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Invalid callback parameters."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */
const getAuthUrl = async (req, res) => {
  try {
    const authUrl = getSpotifyAuthUrl(req.user.id);
    return res.status(200).json({ success: true, authUrl });
  } catch (error) {
    console.error('Error generating Spotify auth URL:', error);
    return res.status(500).json({ success: false, message: 'Napaka pri generiranju povezave.' });
  }
};

/**
 * @openapi
 * /spotify/callback:
 *  post:
 *   summary: Handle Spotify OAuth callback
 *   description: Exchange authorization code for access token and fetch user's Spotify data
 *   tags: [Spotify]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       required:
 *        - code
 *       properties:
 *        code:
 *         type: string
 *         description: Authorization code from Spotify
 *         example: "AQDx7..."
 *        state:
 *         type: string
 *         description: User ID state parameter
 *         example: "507f1f77bcf86cd799439011"
 *   responses:
 *    '200':
 *     description: Successfully connected Spotify account
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: object
 *          properties:
 *           spotifyUserId:
 *            type: string
 *           topArtists:
 *            type: array
 *            items:
 *             type: object
 *    '400':
 *     description: Bad Request - invalid timeframe parameter.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Invalid callback parameters."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */
const handleCallback = async (req, res) => {
  const { code, state } = req.body;

  if (!code) {
    return res.status(400).json({ success: false, message: 'Authorization code manjka.' });
  }

  try {
    // 1. Zamenjaj code za token
    const { accessToken, refreshToken, expiresIn } = await exchangeCodeForToken(code);

    // 2. Pridobi Spotify profil
    const spotifyProfile = await getSpotifyProfile(accessToken);

    // 3. Pridobi top artists (tisti ki jih poslušaš)
    const topArtists = await getUserTopArtists(accessToken);

    // 4. Pridobi followed artists (tisti ki jih explicitno followaš)
    const followedArtists = await getFollowedArtists(accessToken);

    // 5. Združi oboje (da dobimo vse)
    const allArtists = [...topArtists, ...followedArtists];

    // Odstrani duplikate (če kdo nastopa v obeh seznamih)
    const uniqueArtists = Array.from(
      new Map(allArtists.map((artist) => [artist.spotifyId, artist])).values(),
    );

    console.log('\n=== SPOTIFY ARTISTS ===');
    console.log('User ID:', req.user.id);
    console.log('Top artists (poslušaš):', topArtists.length);
    console.log('Followed artists (followaš):', followedArtists.length);
    console.log('Unique artists total:', uniqueArtists.length);
    console.log('All artists:', uniqueArtists.map((a) => a.name).join(', '));
    console.log('=========================\n');

    // 6. Shrani v bazo
    const user = await User.findById(req.user.id);
    user.spotifyIntegration = {
      spotifyConnected: true,
      spotifyUserId: spotifyProfile.spotifyId,
      accessToken: accessToken,
      refreshToken: refreshToken,
      tokenExpiry: Date.now() + expiresIn * 1000,
      topArtists: uniqueArtists.map((a) => ({
        spotifyId: a.spotifyId,
        name: a.name,
        genres: a.genres,
      })),
    };
    await user.save();

    // 7. Poskusi povezati Spotify artiste z lokalnimi artisti
    await matchSpotifyArtistsWithLocal(user._id, uniqueArtists);

    return res.status(200).json({
      success: true,
      data: {
        spotifyUserId: spotifyProfile.spotifyId,
        topArtists: uniqueArtists,
      },
    });
  } catch (error) {
    console.error('Spotify callback error:', error);
    return res
      .status(500)
      .json({ success: false, message: 'Napaka pri povezovanju Spotify računa.' });
  }
};

/**
 * @openapi
 * /spotify/disconnect:
 *  post:
 *   summary: Disconnect Spotify account
 *   description: Disconnect user's Spotify account and remove stored data
 *   tags: [Spotify]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Successfully disconnected Spotify account
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         message:
 *          type: string
 *          example: "Spotify račun odklopljen."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */

const disconnectSpotify = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.spotifyIntegration = {
      spotifyConnected: false,
      spotifyUserId: null,
      accessToken: null,
      refreshToken: null,
      tokenExpiry: null,
      topArtists: [],
    };
    await user.save();

    return res.status(200).json({ success: true, message: 'Spotify račun odklopljen.' });
  } catch (error) {
    console.error('Spotify disconnect error:', error);
    return res.status(500).json({ success: false, message: 'Napaka pri odklapljanju.' });
  }
};

/**
 * @openapi
 * /spotify/recommendations:
 *  get:
 *   summary: Get recommended artists based on Spotify data
 *   description: Fetch concerts of artists followed or frequently listened to on Spotify
 *   tags: [Spotify]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Successfully fetched recommended artists
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: array
 *          items:
 *           $ref: '#/components/schemas/Concert'
 *    '400':
 *     description: Bad Request - Spotify not connected.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Spotify ni povezan."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */

const getRecommendedArtists = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user.spotifyIntegration?.spotifyConnected) {
      return res.status(400).json({ success: false, message: 'Spotify ni povezan.' });
    }

    const names = (user.spotifyIntegration.topArtists || []).map((a) => a.name).filter(Boolean);

    if (!names.length) {
      return res.status(200).json({ success: true, data: [] });
    }

    // 1) Najdi lokalne artiste, ki se ujemajo z imeni iz Spotify
    const regexes = names.map((n) => new RegExp(`^${escapeRegex(n.trim())}$`, 'i'));

    const matchedArtists = await Artist.find({ name: { $in: regexes } }).select('_id name');
    const artistIds = matchedArtists.map((a) => a._id);

    if (!artistIds.length) {
      return res.status(200).json({ success: true, data: [] });
    }

    // 2) Najdi prihajajoče koncerte teh artistov
    const recommendedConcerts = await Concert.find({
      artists: { $in: artistIds },
      date: { $gte: new Date() },
      // če imaš status v schema:
      // status: 'active',
    })
      .populate('artists')
      .sort({ date: 1 })
      .limit(10);

    return res.status(200).json({ success: true, data: recommendedConcerts });
  } catch (error) {
    console.error('Recommendations error:', error);
    return res.status(500).json({ success: false, message: 'Napaka pri pridobivanju priporočil.' });
  }
};

/**
 * @openapi
 * /spotify/data:
 *  get:
 *   summary: Get stored Spotify data
 *   description: Retrieve user's stored Spotify integration data
 *   tags: [Spotify]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Successfully fetched Spotify data
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: object
 *          properties:
 *           spotifyUserId:
 *            type: string
 *           topArtists:
 *            type: array
 *            items:
 *             type: object
 *           connectedAt:
 *            type: string
 *            format: date-time
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri vračanju podatkov iz baze."
 */

// Nov endpoint za debug - pridobi shranjene Spotify artiste
const getSpotifyData = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user.spotifyIntegration?.spotifyConnected) {
      return res.status(400).json({ success: false, message: 'Spotify ni povezan.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        spotifyUserId: user.spotifyIntegration.spotifyUserId,
        topArtists: user.spotifyIntegration.topArtists,
        connectedAt: user.spotifyIntegration.tokenExpiry
          ? new Date(user.spotifyIntegration.tokenExpiry - 3600000)
          : null,
      },
    });
  } catch (error) {
    console.error('Get Spotify data error:', error);
    return res.status(500).json({ success: false, message: 'Napaka pri pridobivanju podatkov.' });
  }
};

// Helper funkcija: Poveži Spotify artiste z lokalnimi artisti
async function matchSpotifyArtistsWithLocal(userId, spotifyArtists) {
  try {
    const user = await User.findById(userId);
    const artistNames = spotifyArtists.map((a) => a.name);

    console.log('\n=== SPOTIFY MATCHING DEBUG ===');
    console.log('Spotify Artists from API:', artistNames);

    // Pridobi vse artiste iz baze za primerjavo
    const allLocalArtists = await Artist.find({}).select('name');
    console.log(
      'All Local Artists in DB:',
      allLocalArtists.map((a) => a.name),
    );

    // Poišči ujemajoče artiste v bazi (case-insensitive, trimmed)
    const matchedArtists = await Artist.find({
      name: {
        $in: artistNames.map((n) => new RegExp(`^${n.trim()}$`, 'i')),
      },
    });

    console.log(
      'Matched Artists:',
      matchedArtists.map((a) => a.name),
    );
    console.log('Match count:', matchedArtists.length);

    // Avtomatsko dodaj v favorite (če še niso)
    let addedCount = 0;

    // Initialize favoriteArtists če ne obstaja
    if (!user.favoriteArtists) {
      user.favoriteArtists = [];
    }

    for (const artist of matchedArtists) {
      if (!user.favoriteArtists.includes(artist._id)) {
        user.favoriteArtists.push(artist._id);
        addedCount++;
      }
    }

    await user.save();
    console.log(`Added ${addedCount} new artists to favorites`);
    console.log('=== END DEBUG ===\n');
  } catch (error) {
    console.error('Error matching Spotify artists:', error);
  }
}

export default {
  getAuthUrl,
  handleCallback,
  disconnectSpotify,
  getRecommendedArtists,
  getSpotifyData,
};
