import Artist from '../models/artists.js';
import User from '../models/users.js';
import Analytics from '../models/analytics.js';
import analyticsService from '../services/analytics.js';

/**
 * @openapi
 * /artists:
 *  get:
 *   summary: Get all artists
 *   description: Retrieve a paginated list of artists with optional search filter
 *   tags: [Artists]
 *   parameters:
 *    - in: query
 *      name: page
 *      schema:
 *       type: integer
 *       default: 1
 *       minimum: 1
 *      description: Page number for pagination
 *      example: 1
 *    - in: query
 *      name: limit
 *      schema:
 *       type: integer
 *       default: 30
 *       minimum: 1
 *       maximum: 100
 *      description: Number of items per page
 *      example: 30
 *    - in: query
 *      name: search
 *      schema:
 *       type: string
 *      description: Search artists by name (case-insensitive)
 *      example: Joker Out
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
 *            description: Total number of artists
 *            example: 50
 *           page:
 *            type: integer
 *            description: Current page number
 *            example: 1
 *           totalPages:
 *            type: integer
 *            description: Total number of pages
 *            example: 2
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri pridobivanju seznama izvajalcev"
 */
export const getAllArtists = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const search = req.query.search || '';

    let query = {};

    // Add search filter if provided
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const total = await Artist.countDocuments(query);

    const artists = await Artist.find(query)
      .select('_id name image genre spotifyId followerCount')
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      data: artists,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching artists:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju seznama izvajalcev',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /artists/{id}:
 *  get:
 *   summary: Get artist by ID
 *   description: Retrieve details of a specific artist by their ID
 *   tags: [Artists]
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Artist ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
 *   responses:
 *    '200':
 *     description: Artist details retrieved successfully
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *    '404':
 *     description: Artist not found
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Izvajalec ni najden"
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri pridobivanju izvajalca"
 */
export const getArtistById = async (req, res) => {
  try {
    const artist = await Artist.findById(req.params.id);

    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ni najden',
      });
    }

    res.status(200).json({
      success: true,
      data: artist,
    });
  } catch (error) {
    console.error('Error fetching artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju izvajalca',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /artists:
 *  post:
 *   summary: Create a new artist
 *   description: Create a new artist with optional image upload (multipart/form-data). Admin only.
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    required: true
 *    content:
 *     multipart/form-data:
 *      schema:
 *       type: object
 *       required:
 *        - name
 *        - createdBy
 *       properties:
 *        name:
 *         type: string
 *         description: Artist name
 *         example: "Joker Out"
 *        genre:
 *         type: string
 *         description: JSON array of genres
 *         example: '["rock","indie"]'
 *        spotifyId:
 *         type: string
 *         description: Spotify artist ID
 *         example: "3qm84nBOXUEQ2vnTfUTTFC"
 *        image:
 *         type: string
 *         format: binary
 *         description: Artist image file (max 5MB)
 *        createdBy:
 *         type: string
 *         description: User ID of the creator
 *         example: "507f1f77bcf86cd799439011"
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
 *          example: "Izvajalec je bil uspešno ustvarjen"
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *         existed:
 *          type: boolean
 *          example: false
 *    '200':
 *     description: Artist already exists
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
 *          example: "Izvajalec že obstaja"
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *         existed:
 *          type: boolean
 *          example: true
 *    '400':
 *     description: Bad request - validation error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Ime izvajalca je obvezno"
 *    '401':
 *     description: Unauthorized - JWT token missing or invalid
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Niste prijavljeni"
 *    '403':
 *     description: Forbidden - not an admin
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Nimate dovoljenja za to akcijo"
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri ustvarjanju izvajalca"
 */
export const createArtist = async (req, res) => {
  try {
    let parsedBody = { ...req.body };

    // Parse JSON fields from FormData
    if (typeof req.body.genre === 'string') {
      try {
        parsedBody.genre = JSON.parse(req.body.genre);
      } catch (e) {
        parsedBody.genre = [];
      }
    }

    const { name, spotifyId, createdBy } = parsedBody;
    const genre = parsedBody.genre || [];

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Ime izvajalca je obvezno',
      });
    }

    if (!createdBy) {
      return res.status(400).json({
        success: false,
        message: 'createdBy je obvezen',
      });
    }

    // Check if artist with this name already exists
    const existingArtist = await Artist.findOne({ name: name.trim() });
    if (existingArtist) {
      return res.status(200).json({
        success: true,
        message: 'Izvajalec že obstaja',
        data: existingArtist,
        existed: true,
      });
    }

    // Handle uploaded image from multer
    const imageUrl = req.file ? `/uploads/artists/${req.file.filename}` : 'https://koncerti.live/uploads/artists/default-artist.png';

    // Create new artist
    const artistData = {
      name: name.trim(),
      image: imageUrl,
      genre: genre,
      spotifyId: spotifyId || null,
      followers: [],
      followerCount: 0,
      createdBy: createdBy,
    };

    const artist = await Artist.create(artistData);

    // Posodobi analytics - increment totalArtists
    await analyticsService.incrementField('totalArtists', 1);

    res.status(201).json({
      success: true,
      message: 'Izvajalec je bil uspešno ustvarjen',
      data: artist,
      existed: false,
    });
  } catch (error) {
    console.error('Error creating artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri ustvarjanju izvajalca',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /artists/{id}:
 *  put:
 *   summary: Update an artist
 *   description: Update artist details. Admin only.
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Artist ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        name:
 *         type: string
 *         example: "Updated Artist Name"
 *        image:
 *         type: string
 *         example: "/uploads/artists/artist-123.jpg"
 *        genre:
 *         type: array
 *         items:
 *          type: string
 *         example: ["rock", "pop"]
 *        spotifyId:
 *         type: string
 *         example: "3qm84nBOXUEQ2vnTfUTTFC"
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
 *          example: "Izvajalec je bil uspešno posodobljen"
 *         data:
 *          $ref: '#/components/schemas/Artist'
 *    '404':
 *     description: Artist not found
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Izvajalec ni najden"
 *    '401':
 *     description: Unauthorized - JWT token missing or invalid
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Niste prijavljeni"
 *    '403':
 *     description: Forbidden - not an admin
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Nimate dovoljenja za to akcijo"
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri posodabljanju izvajalca"
 */
export const updateArtist = async (req, res) => {
  try {
    const { name, image, genre, spotifyId } = req.body;

    const artist = await Artist.findById(req.params.id);

    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ni najden',
      });
    }

    // Update fields
    if (name) artist.name = name.trim();
    if (image) artist.image = image;
    if (genre) artist.genre = genre;
    if (spotifyId !== undefined) artist.spotifyId = spotifyId;

    await artist.save();

    res.status(200).json({
      success: true,
      message: 'Izvajalec je bil uspešno posodobljen',
      data: artist,
    });
  } catch (error) {
    console.error('Error updating artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju izvajalca',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /artists/{id}:
 *  delete:
 *   summary: Delete an artist
 *   description: Delete an artist by ID. Automatically removes from followers and analytics. Admin only.
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Artist ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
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
 *          example: "Izvajalec je bil uspešno izbrisan"
 *         data:
 *          type: object
 *          example: {}
 *    '404':
 *     description: Artist not found
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Izvajalec ni najden"
 *    '401':
 *     description: Unauthorized - JWT token missing or invalid
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Niste prijavljeni"
 *    '403':
 *     description: Forbidden - not an admin
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Nimate dovoljenja za to akcijo"
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: false
 *         message:
 *          type: string
 *          example: "Napaka pri brisanju izvajalca"
 */
export const deleteArtist = async (req, res) => {
  try {
    const artist = await Artist.findById(req.params.id);

    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ni najden',
      });
    }

    await artist.deleteOne();

    // Odstrani artista iz vseh uporabnikov, ki ga followajo
    await User.updateMany(
      { followedArtists: req.params.id },
      { $pull: { followedArtists: req.params.id } },
    );

    // Posodobi analytics - decrement totalArtists
    await analyticsService.incrementField('totalArtists', -1);

    // Odstrani artista iz topArtists v analytics
    const analytics = await Analytics.findOne({ timeframe: 'cumulative' });
    if (analytics && analytics.topArtists) {
      analytics.topArtists = analytics.topArtists.filter(
        (entry) => entry.artist.toString() !== req.params.id.toString(),
      );
      await analytics.save();
    }

    res.status(200).json({
      success: true,
      message: 'Izvajalec je bil uspešno izbrisan',
      data: {},
    });
  } catch (error) {
    console.error('Error deleting artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri brisanju izvajalca',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /artists/{artistId}/follow:
 *  put:
 *   summary: Sledi izvajalcu
 *   description: Dodaj uporabnika med sledilce izvajalca
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: artistId
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: ID izvajalca
 *      required: true
 *      example: 691b677bb0db4e5828603aff
 *   responses:
 *    '200':
 *     description: Sledenje uspešno
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: Sledenje izvajalcu uspešno
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: ID uporabnika je obvezen
 *    '409':
 *     description: Konflikt
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Uporabnik že sledi izvajalcu
 *    '500':
 *     description: Napaka pri dodajanju izvajalca
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri sledenju izvajalcu
 */
export const followArtist = async (req, res) => {
  try {
    const artistId = req.params.artistId;
    const userId = req.user._id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'ID uporabnika je obvezen',
      });
    }

    if (!/^[a-fA-F\d]{24}$/.test(userId) || !/^[a-fA-F\d]{24}$/.test(artistId)) {
      return res.status(400).json({
        success: false,
        message: 'ID uporabnika ali izvajalca je napačne oblike',
      });
    }

    let artist = await Artist.findById(artistId);
    if (!artist) {
      return res.status(400).json({
        success: false,
        message: 'Izvajalec s tem ID ne obstaja',
      });
    }

    let user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Uporabnik s tem ID ne obstaja',
      });
    }

    const alreadyFollowing =
      (artist.followers || []).some((f) => f.toString() === userId) ||
      (user.followedArtists || []).some((a) => a.toString() === artistId);

    if (alreadyFollowing) {
      return res.status(409).json({
        success: false,
        message: 'Uporabnik že sledi izvajalcu',
      });
    }

    artist.followers.push(userId);
    artist.followerCount = (artist.followerCount || 0) + 1;
    user.followedArtists.push(artistId);

    await artist.save();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Sledenje izvajalcu uspešno',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Napaka pri sledenju' });
  }
};

/**
 * @openapi
 * /artists/{artistId}/unfollow:
 *  put:
 *   summary: Prenehaj slediti izvajalcu
 *   description: Odstrani uporabnika iz sledilcev izvajalca
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: artistId
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: ID izvajalca
 *      required: true
 *      example: 691b677bb0db4e5828603aff
 *   responses:
 *    '200':
 *     description: Prenehanje sledenja
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: Uporabnik je uspešno prenehal slediti izvajalcu
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: ID uporabnika je obvezen
 *    '409':
 *     description: Konflikt
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Uporabnik ne sledi izvajalcu
 *    '500':
 *     description: Napaka pri dodajanju izvajalca
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri prenehanju sledenja
 */
export const unfollowArtist = async (req, res) => {
  try {
    const artistId = req.params.artistId;
    const userId = req.user._id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'ID uporabnika je obvezen',
      });
    }

    if (!/^[a-fA-F\d]{24}$/.test(userId) || !/^[a-fA-F\d]{24}$/.test(artistId)) {
      return res.status(400).json({
        success: false,
        message: 'ID uporabnika ali izvajalca je napačne oblike',
      });
    }

    let artist = await Artist.findById(artistId);
    if (!artist) {
      return res.status(400).json({
        success: false,
        message: 'Izvajalec s tem ID ne obstaja',
      });
    }

    let user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Uporabnik s tem ID ne obstaja',
      });
    }

    const alreadyFollowing =
      (artist.followers || []).some((f) => f.toString() === userId) ||
      (user.followedArtists || []).some((a) => a.toString() === artistId);

    if (!alreadyFollowing) {
      return res.status(409).json({
        success: false,
        message: 'Uporabnik ne sledi izvajalcu',
      });
    }

    artist.followers.pull(userId);
    artist.followerCount = artist.followerCount - 1;
    user.followedArtists.pull(artistId);

    await artist.save();
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Uporabnik je uspešno prenehal slediti izvajalcu',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri prenehanju sledenja',
    });
  }
};

/**
 * @openapi
 * /artists/page:
 *  get:
 *   summary: Pridobi seznam izvajalcev (paginacija)
 *   description: Vrne izvajalce po straneh
 *   tags: [Artists]
 *   parameters:
 *    - name: page
 *      in: query
 *      schema:
 *       type: integer
 *       minimum: 1
 *      description: Številka strani
 *      example: 1
 *    - name: limit
 *      in: query
 *      schema:
 *       type: integer
 *       minimum: 1
 *       maximum: 100
 *      description: Število izvajalcev na stran
 *      example: 20
 *    - name: search
 *      in: query
 *      schema:
 *       type: string
 *      description: Filter po imenu izvajalca
 *      example: Ana
 *    - name: sort
 *      in: query
 *      schema:
 *       type: string
 *       enum: [name, -name]
 *      description: Sortiranje rezultatov
 *      example: name
 *   responses:
 *    '200':
 *     description: Stran seznama izvajalcev
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *         page:
 *          type: integer
 *         totalPages:
 *          type: integer
 *         total:
 *          type: integer
 *         limit:
 *          type: integer
 *         data:
 *          type: array
 *          items:
 *           $ref: '#/components/schemas/Artist'
 *    '500':
 *     description: Napaka pri pridobivanju izvajalcev
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri pridobivanju strani izvajalcev
 */
export const getArtistsPaginated = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 9, 50);
    const search = req.query.search || '';
    const sort = req.query.sort || 'name';

    const query = search ? { name: { $regex: search, $options: 'i' } } : {};

    const total = await Artist.countDocuments(query);

    const artists = await Artist.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: artists,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju strani izvajalcev',
    });
  }
};

/**
 * @openapi
 * /artists/followed:
 *  get:
 *   summary: Pridobi izvajalce, ki jim prijavljeni uporabnik sledi
 *   description: Vrne seznam izvajalcev, ki jim prijavljeni uporabnik sledi
 *   tags: [Artists]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Uspešno pridobljeni spremljani izvajalci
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
 *           type: string
 *           pattern: '^[a-fA-F\d]{24}$'
 *    '400':
 *     description: Neobstoječ uporabnik
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Uporabnik ne obstaja
 *    '500':
 *     description: Napaka pri pridobivanju izvajalcev
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri pridobivanju izvajalcev
 */
export const getFollowedArtists = async (req, res) => {
  try {
    const userId = req.user._id;

    if (!/^[a-fA-F\d]{24}$/.test(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven id uporabnika',
      });
    }

    //const user = await User.findById(userId).populate('followedArtists');
    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Uporabnik ne obstaja',
      });
    }

    return res.status(200).json({
      success: true,
      data: user.followedArtists,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju izvajalcev',
    });
  }
};

/**
 * @openapi
 * /artists/names:
 *  get:
 *   summary: Pridobi seznam imen izvajalcev
 *   description: Vrne seznam imen izvajalcev
 *   tags: [Artists]
 *   parameters:
 *    - name: search
 *      in: query
 *      required: false
 *      description: Iskalni niz za filtriranje imen izvajalcev (case-insensitive)
 *      schema:
 *       type: string
 *       example: an
 *    - name: sort
 *      in: query
 *      required: false
 *      description: Sortiranje rezultatov
 *      schema:
 *       type: string
 *       enum: [name, -name]
 *      example: name
 *   responses:
 *    '200':
 *     description: Uspešno vrnjen seznam imen izvajalcev.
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
 *           type: object
 *           properties:
 *            name:
 *             type: string
 *             example: Ana Novak
 *    '400':
 *     description: Neveljavni podatki
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Neveljavni parametri poizvedbe
 *    '500':
 *     description: Napaka pri pridobivanju imen izvajalcev
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: Napaka pri pridobivanju imen izvajalcev
 */
export const getArtistNames = async (req, res) => {
  try {
    const search = req.query.search || '';
    const sort = req.query.sort || 'name';

    const query = search ? { name: { $regex: search, $options: 'i' } } : {};

    const artists = await Artist.find(query).sort(sort).select('name -_id').lean();

    return res.status(200).json({
      success: true,
      data: artists,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju imen izvajalcev',
    });
  }
};
