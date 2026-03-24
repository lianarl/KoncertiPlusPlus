import Artist from '../models/artists.js';
import User from '../models/users.js';
import Analytics from '../models/analytics.js';
import analyticsService from '../services/analytics.js';

/**
 * @openapi
 * /artists:
 *  get:
 *   summary: Get all artists
 *   description: Retrieve paginated list of all artists with optional filters (admin only)
 *   tags: [ArtistsOLD]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: query
 *      name: page
 *      schema:
 *       type: integer
 *       default: 1
 *      example: 1
 *    - in: query
 *      name: limit
 *      schema:
 *       type: integer
 *       default: 30
 *      example: 30
 *    - in: query
 *      name: search
 *      schema:
 *       type: string
 *      example: "Ana"
 *   responses:
 *    '200':
 *     description: Successfully retrieved artists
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
 *           $ref: '#/components/schemas/Artist'
 *         pagination:
 *          type: object
 *          properties:
 *           total:
 *            type: integer
 *           page:
 *            type: integer
 *           totalPages:
 *            type: integer
 *    '400':
 *     description: Invalid query parameters
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Invalid query parameters
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User not authenticated
 *    '403':
 *     description: Forbidden - user is not an admin.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User does not have admin privileges
 *    '500':
 *     description: Error fetching artists
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Error fetching artists
 */

// GET /api/artists - get all artists (admin)
const getAllArtists = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 30;
    const search = req.query.search || '';

    const offset = (page - 1) * limit;

    const { artists, totalCount } = await Artist.getPaginated({
      offset,
      limit,
      search,
    });

    res.status(200).json({
      success: true,
      data: artists,
      pagination: {
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching artists:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri pridobivanju izvajalcev.',
    });
  }
};

/**
 * @openapi
 * /artists:
 *  post:
 *   summary: Create a new artist
 *   description: Create a new artist (admin only)
 *   tags: [ArtistsOLD]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       $ref: '#/components/schemas/Artist'
 *   responses:
 *    '201':
 *     description: Artist created successfully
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
 *          example: "Izvajalec uspešno ustvarjen."
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *    '400':
 *     description: Invalid artist data
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Neveljavni podatki izvajalca
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User not authenticated
 *    '403':
 *     description: Forbidden - user is not an admin.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User does not have admin privileges
 *    '500':
 *     description: Error creating artist
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Prišlo je do napake pri ustvarjanju izvajalca.
 */

// POST /api/artists - create artist (admin)
const createArtist = async (req, res) => {
  try {
    const artistData = {
      ...req.body,
      createdBy: req.user._id,
    };

    const artist = await Artist.create(artistData);

    // Posodobi analytics - increment totalArtists
    await analyticsService.incrementField('totalArtists', 1);

    console.log(`Artist ${artist._id} created, totalArtists incremented`);

    res.status(201).json({
      success: true,
      message: 'Izvajalec uspešno ustvarjen.',
      data: artist,
    });
  } catch (error) {
    console.error('Error creating artist:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Prišlo je do napake pri ustvarjanju izvajalca.',
    });
  }
};

/**
 * @openapi
 * /artists/{artistId}:
 *  put:
 *   summary: Update an artist
 *   description: Update an existing artist by ID (admin only)
 *   tags: [ArtistsOLD]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: artistId
 *      required: true
 *      schema:
 *       type: string
 *      example: "64a7b2f5c9e1f2a5b6c7d8e9"
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       $ref: '#/components/schemas/Artist'
 *   responses:
 *    '200':
 *     description: Artist updated successfully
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
 *          example: "Izvajalec uspešno posodobljen."
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *    '403':
 *     description: Forbidden - user is not an admin.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User does not have admin privileges
 *    '404':
 *     description: Artist not found
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Izvajalec ni bil najden.
 *    '500':
 *     description: Error updating artist
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Prišlo je do napake pri posodabljanju izvajalca.
 */

// PUT /api/artists/:artistId - update artist (admin)
const updateArtist = async (req, res) => {
  try {
    const { artistId } = req.params;

    const artist = await Artist.findByIdAndUpdate(artistId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ni bil najden.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Izvajalec uspešno posodobljen.',
      data: artist,
    });
  } catch (error) {
    console.error('Error updating artist:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Prišlo je do napake pri posodabljanju izvajalca.',
    });
  }
};

/**
 * @openapi
 * /artists/{artistId}:
 *  delete:
 *   summary: Delete an artist
 *   description: Delete an existing artist by ID (admin only)
 *   tags: [ArtistsOLD]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: artistId
 *      required: true
 *      schema:
 *       type: string
 *      example: "64a7b2f5c9e1f2a5b6c7d8e9"
 *   responses:
 *    '200':
 *     description: Artist deleted successfully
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
 *          example: "Izvajalec uspešno izbrisan."
 *    '403':
 *     description: Forbidden - user is not an admin.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: User does not have admin privileges
 *    '404':
 *     description: Artist not found
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Izvajalec ni bil najden.
 *    '500':
 *     description: Error deleting artist
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Prišlo je do napake pri brisanju izvajalca.
 */

// DELETE /api/artists/:artistId - delete artist (admin)
const deleteArtist = async (req, res) => {
  try {
    const { artistId } = req.params;

    const artist = await Artist.findByIdAndDelete(artistId);

    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ni bil najden.',
      });
    }

    // Odstrani artista iz vseh uporabnikov, ki ga followajo
    await User.updateMany({ followedArtists: artistId }, { $pull: { followedArtists: artistId } });

    // Posodobi analytics - decrement totalArtists
    await analyticsService.incrementField('totalArtists', -1);

    // Odstrani artista iz topArtists v analytics
    const analytics = await Analytics.findOne({ timeframe: 'cumulative' });
    if (analytics && analytics.topArtists) {
      analytics.topArtists = analytics.topArtists.filter(
        (entry) => entry.artist.toString() !== artistId.toString(),
      );
      await analytics.save();
    }

    console.log(`Artist ${artistId} deleted and removed from analytics`);

    res.status(200).json({
      success: true,
      message: 'Izvajalec uspešno izbrisan.',
    });
  } catch (error) {
    console.error('Error deleting artist:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri brisanju izvajalca.',
    });
  }
};

export default {
  getAllArtists,
  createArtist,
  updateArtist,
  deleteArtist,
};
