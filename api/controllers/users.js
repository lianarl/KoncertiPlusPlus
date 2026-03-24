import mongoose from 'mongoose';
import User from '../models/users.js';
import Ticket from '../models/tickets.js';
import Artist from '../models/artists.js';
import { generateToken, setTokenCookie } from '../utils/jwt.js';
import analyticsService from '../services/analytics.js';

/**
 * @openapi
 * /users:
 *  get:
 *   summary: Retrieves paginated user form submissions
 *   description: Retrieves a paginated list of user form submissions. Accessible only to admin users.
 *   tags: [Users]
 *   x-order: 10
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: page
 *      in: query
 *      schema:
 *       type: integer
 *       minimum: 1
 *       default: 1
 *      description: Page number for pagination
 *      required: true
 *      example: 1
 *    - name: limit
 *      in: query
 *      schema:
 *       type: integer
 *       minimum: 1
 *       default: 30
 *      description: Number of items per page for pagination
 *      required: true
 *      example: 30
 *    - name: status
 *      in: query
 *      schema:
 *       type: string
 *       enum: [active, inactive, banned]
 *      description: Filter user forms by status
 *      required: true
 *      example: active
 *   responses:
 *    '200':
 *     description: Successfully retrieved paginated array of user forms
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
 *           $ref: '#/components/schemas/User'
 *         pagination:
 *          type: object
 *          properties:
 *           total:
 *            type: integer
 *            description: Total number of contact forms
 *            example: 150
 *           page:
 *            type: integer
 *            description: Current page number
 *            example: 1
 *           totalPages:
 *            type: integer
 *            description: Total number of pages
 *            example: 5
 *    '401':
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
 *        success: false
 *        message: "Prislo je do napake pri pridobivanju uporabnikov."
 */

// GET /api/users : pridobi vse uporabnike za admin dashboard
const getAllUsers = async (req, res) => {
  try {
    let pageNumber = parseInt(req.query.page, 10) || 1;
    let pageSize = parseInt(req.query.limit, 10) || 30;

    if (pageNumber < 1) pageNumber = 1;
    if (pageSize < 1) pageSize = 30;
    if (pageSize > 100) pageSize = 100;

    const offset = (pageNumber - 1) * pageSize;

    const allowedStatuses = ['active', 'inactive', 'banned'];
    const status = allowedStatuses.includes(req.query.status) ? req.query.status : null;
    const search = req.query.search || '';

    const { users, totalCount } = await User.getPaginatedUsers({
      offset,
      limit: pageSize,
      status,
      search,
    });
    console.log(`Retrieved ${users.length} users for page ${pageNumber} with status ${status}`);
    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        total: totalCount,
        page: pageNumber,
        totalPages: totalCount > 0 ? Math.ceil(totalCount / pageSize) : 0,
      },
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'An error occurred while fetching users' });
  }
};

/**
 * @openapi
 * /users/me:
 *  get:
 *   summary: Retrieves user profile by ID
 *   description: Retrieves detailed profile information for a user by their ID. Accessible to the user themselves or admin users.
 *   tags: [Users]
 *   x-order: 20
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: userId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *      description: ID of the user to retrieve profile for
 *      example: 69222118946b3cd4d6436016
 *   responses:
 *    '200':
 *     description: Successfully retrieved user profile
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
 *           user:
 *            type: object
 *            properties:
 *             _id:
 *              type: string
 *              example: "6925e5a007ec8a74fc92e4b5"
 *             username:
 *              type: string
 *              example: "Janez Novak"
 *             email:
 *              type: string
 *              example: "janez@example.com"
 *             profileImage:
 *              type: string
 *              example: "/uploads/users/avatar.jpg"
 *             role:
 *              type: string
 *              enum: [user, admin]
 *              example: "user"
 *             status:
 *              type: string
 *              enum: [active, inactive, banned]
 *              example: "active"
 *             createdAt:
 *              type: string
 *              format: date-time
 *              example: "2024-11-22T10:00:00Z"
 *           blockchain:
 *            type: object
 *            properties:
 *             domain:
 *              type: string
 *              example: "bk92e4b5.nc9h5d"
 *             verified:
 *              type: boolean
 *              example: true
 *           stats:
 *            type: object
 *            properties:
 *             totalTickets:
 *              type: integer
 *              example: 129
 *             activeTickets:
 *              type: integer
 *              example: 45
 *             followingArtists:
 *              type: integer
 *              example: 8
 *           tickets:
 *            type: array
 *            items:
 *             type: object
 *             properties:
 *              _id:
 *               type: string
 *               example: "692ec123abc456def789"
 *              concert:
 *               type: object
 *               properties:
 *                _id:
 *                 type: string
 *                 example: "6925c045ea0ff2f6291b4764"
 *                title:
 *                 type: string
 *                 example: "Louis Tomlinson - World Tour 2026"
 *                date:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-10-10T20:00:00Z"
 *                venue:
 *                 type: object
 *                 properties:
 *                  name:
 *                   type: string
 *                   example: "Stadthalle Graz"
 *                  city:
 *                   type: string
 *                   example: "Graz"
 *                image:
 *                 type: string
 *                 example: "/uploads/concerts/louis-tomlinson.jpg"
 *                artist:
 *                 type: object
 *                 properties:
 *                  _id:
 *                   type: string
 *                   example: "6925abc123def456"
 *                  name:
 *                   type: string
 *                   example: "Louis Tomlinson"
 *                  image:
 *                   type: string
 *                   example: "/uploads/artists/louis.jpg"
 *              seatNumber:
 *               type: string
 *               example: "A12"
 *              price:
 *               type: number
 *               example: 50.00
 *              purchasedAt:
 *               type: string
 *               format: date-time
 *               example: "2024-11-20T14:30:00Z"
 *              status:
 *               type: string
 *               enum: [valid, used, cancelled]
 *               example: "valid"
 *           favoriteArtists:
 *            type: array
 *            items:
 *             type: object
 *             properties:
 *              _id:
 *               type: string
 *               example: "6925abc123def456"
 *              name:
 *               type: string
 *               example: "Louis Tomlinson"
 *              image:
 *               type: string
 *               example: "/uploads/artists/louis.jpg"
 *              genre:
 *               type: string
 *               example: "Pop"
 *    '401':
 *     description: Forbidden - user access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '404':
 *     description: User not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Uporabnik ne obstaja."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prislo je do napake pri pridobivanju uporabnika."
 */

//GET: /api/users/me : pridobi profil uporabnika za uporabnika
const getUserProfile = async (req, res) => {
  const userId = req.user._id;

  try {
    // 1. Pridobi uporabnika
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ne obstaja.',
      });
    }

    // 2. Pridobi število vstopnic
    const ticketsCount = await Ticket.countDocuments({ user: userId });

    // 3. Pridobi vse vstopnice z detajli koncertov
    const tickets = await Ticket.find({ user: userId })
      .populate({
        path: 'concert',
        select: 'title date venue image artists',
        populate: {
          path: 'artists',
          select: 'name image genre',
        },
      })
      .sort({ 'paymentDetails.purchaseDate': -1 }) // Najnovejše najprej
      .limit(20); // Omejitev na 20 vstopnic

    // 4. Pridobi sledene izvajalce
    const followedArtists = await Artist.find({
      _id: { $in: user.followedArtists || [] },
    }).select('name image genre');

    // 5. Blockchain info (mock data — če nimaš blockchain integracije)
    const blockchainDomain = `bk${user._id.toString().slice(-6)}.nc9h5d`;

    // 6. Sestavi response
    res.status(200).json({
      success: true,
      data: {
        // Uporabnik
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImage: user.profileImage,
          role: user.role,
          status: user.status,
          blockchainWallet: user.blockchainWallet,
          createdAt: user.createdAt,
        },

        // Blockchain
        blockchain: {
          domain: blockchainDomain,
          verified: true, // Mock vrednost
        },

        // Statistika
        stats: {
          totalTickets: ticketsCount,
          activeTickets: tickets.filter((t) => new Date(t.concert?.date) > new Date()).length,
          followingArtists: followedArtists.length,
        },

        // Vstopnice
        tickets: tickets.map((ticket) => ({
          _id: ticket._id,
          concert: {
            _id: ticket.concert?._id,
            title: ticket.concert?.title,
            date: ticket.concert?.date,
            venue: ticket.concert?.venue,
            image: ticket.concert?.image?.[0] || ticket.concert?.image,
            artists: ticket.concert?.artists || [],
          },
          quantity: ticket.quantity,
          ticketDetails: ticket.ticketDetails,
          transportDetails: ticket.transportDetails,
          totalPrice: ticket.totalPrice,
          purchasedAt: ticket.paymentDetails?.purchaseDate,
          status: ticket.status,
        })),

        favoriteArtists: followedArtists.map((artist) => ({
          _id: artist._id,
          name: artist.name,
          image: artist.image,
          genre: artist.genre,
        })),

        notifications: {
          concerts: user.notifications?.concerts || false,
          artists: user.notifications?.artists || false,
          promotions: user.notifications?.promotions || false,
        },

        loyaltyPoints: user.loyaltyPoints || 0,

        spotifyIntegration: {
          spotifyConnected: user.spotifyIntegration?.spotifyConnected || false,
          spotifyUserId: user.spotifyIntegration?.spotifyUserId || null,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju profila.',
    });
  }
};

/**
 * @openapi
 * /users/me/{artistId}:
 *  post:
 *   summary: Adds artist to user's favorite list
 *   description: Adds an artist to the authenticated user's list of favorite artists.
 *   tags: [Users]
 *   x-order: 30
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: artistId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *      description: ID of the artist to add to favorites
 *      example: 69222118946b3cd4d6436016
 *   responses:
 *    '200':
 *     description: Successfully retrieved user profile
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: string
 *          example: "Izvajalec dodan med priljubljene."
 *    '404':
 *     description: User not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Uporabnik ne obstaja."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prislo je do napake pri dodajanju priljubljenega izvajalca."
 */

// POST: /api/users/me/:artistId
const addFavoriteArtist = async (req, res) => {
  const { artistId } = req.params;
  const userId = req.user._id;
  // Preveri, ali je prijavljeni uporabnik isti kot userId
  if (req.user._id.toString() !== userId.toString() && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Nimate dovoljenja.',
    });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ne obstaja.',
      });
    }

    const artist = await Artist.findById(artistId);
    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ne obstaja.',
      });
    }

    // Dodaj izvajalca v followedArtists (če še ni)
    const alreadyFollowing = user.followedArtists.some(
      (id) => id.toString() === artistId.toString(),
    );

    if (!alreadyFollowing) {
      user.followedArtists.push(artistId);
      await user.save();

      // Dodaj userja v followers artista
      const alreadyInFollowers = artist.followers.some((id) => id.toString() === userId.toString());

      if (!alreadyInFollowers) {
        artist.followers.push(userId);
        artist.followerCount = artist.followers.length;
        await artist.save();

        // Posodobi analytics - increment follower count in topArtists
        await analyticsService.editTopArtistArray(artistId, 1);
        console.log(
          `User ${userId} followed artist ${artistId}, analytics updated (new count: ${artist.followerCount})`,
        );
      }
    }

    res.status(200).json({
      success: true,
      message: 'Izvajalec dodan med priljubljene.',
    });
  } catch (error) {
    console.error('Error adding favorite artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri dodajanju.',
    });
  }
};

/**
 * @openapi
 * /users/{userId}/status:
 *  put:
 *   summary: User status update
 *   description: Changes the status of a user (active/inactive/banned). Accessible only to admin users.
 *   tags: [Users]
 *   x-order: 40
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: userId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *       description: ID of the user to update
 *       example: 69222118946b3cd4d6436016
 *   requestBody:
 *    description: New status for the contact form submission
 *    required: true
 *    content:
 *     application/x-www-form-urlencoded:
 *      schema:
 *       type: object
 *       properties:
 *        status:
 *         type: string
 *         enum: [active, blocked, pending]
 *         description: New status for the user form submission
 *         example: active
 *   responses:
 *    '201':
 *     description: Successfully submitted user status update
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/User'
 *    '400':
 *     description: Invalid input data
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        missing fields:
 *         value:
 *          success: false
 *          message: "Vsa polja so obvezna."
 *    '401':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prislo je do napake pri shranjevanju obrazca. Poskusite znova."
 */

// PUT: /api/users/:usreId/status : posodobi status uporabnika (aktiviran/deaktiviran/banan)
const updateUserStatus = async (req, res) => {
  console.log('🔍 req.params:', req.params);
  console.log('🔍 userId:', req.params.userId);
  const userId = req.params.userId;
  const { status } = req.body;

  // Validacija statusa
  const allowedStatuses = ['active', 'blocked', 'pending'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Neveljaven status. Dovoljeni statusi: active, blocked, pending.',
    });
  }

  // Validacija ID-ja
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({
      success: false,
      message: 'Neveljaven ID uporabnika.',
    });
  }

  try {
    // Posodobi uporabnika (1 DB operacija)
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true, runValidators: true }, // new: true vrne posodobljen dokument
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ne obstaja.',
      });
    }

    console.log(`User ${userId} status updated to ${status}`);

    res.status(200).json({
      success: true,
      message: `Status uporabnika ${updatedUser.username} posodobljen na "${status}".`,
      data: {
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        status: updatedUser.status,
      },
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju statusa uporabnika.',
    });
  }
};

/**
 * @openapi
 * /users/me:
 *  put:
 *   summary: User profile update
 *   description: Changes the profile of a user. Accessible to the user themselves. !!!!!!!!! User id is taken from the JWT token !!!!!!!!!!.
 *   tags: [Users]
 *   x-order: 50
 *   security:
 *    - jwt: []
 *   requestBody:
 *    description: New profile data for the user
 *    required: true
 *    content:
 *     application/x-www-form-urlencoded:
 *      schema:
 *       type: object
 *       properties:
 *        firstName:
 *         type: string
 *         description: First name of the user
 *         minLength: 2
 *         maxLength: 50
 *         example: Janez
 *        lastName:
 *         type: string
 *         description: Last name of the user
 *         minLength: 2
 *         maxLength: 50
 *         example: Novak
 *        username:
 *         type: string
 *         description: Username of the user
 *         minLength: 3
 *         maxLength: 30
 *         example: janeznovak
 *        email:
 *         type: string
 *         description: Email address of the user
 *         example: janez.novak@example.com
 *        blockchainWallet:
 *         type: string
 *         description: Blockchain wallet address of the user
 *         example: 0x1234567890abcdef1234567890abcdef12345678
 *        profileImage:
 *         type: string
 *         description: URL of the user's profile image
 *         example: /images/janeznovak.jpg
 *        password:
 *         type: string
 *         description: New password for the user
 *         minLength: 6
 *         example: newsecurepassword
 *        passwordConfirm:
 *         type: string
 *         description: New password confirmation for the user
 *         minLength: 6
 *         example: newsecurepassword
 *        concerts:
 *         type: boolean
 *         description: Notification preference for concerts
 *         example: true
 *        artists:
 *         type: boolean
 *         description: Notification preference for artists
 *         example: false
 *        promotions:
 *         type: boolean
 *         description: Notification preference for promotions
 *         example: true
 *   responses:
 *    '201':
 *     description: Successfully submitted user profile update
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/User'
 *       example:
 *        success: true
 *        message: "Profil uspešno posodobljen."
 *    '400':
 *     description: Invalid input data
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        email exists:
 *         value:
 *          success: false
 *          message: "Ta email naslov je že v uporabi."
 *        username exists:
 *         value:
 *          success: false
 *          message: "To uporabniško ime je že zasedeno."
 *    '404':
 *     description: User not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Uporabnik ne obstaja."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prislo je do napake pri shranjevanju podatkov profila. Poskusite znova."
 */

// PUT: /api/users/me — posodobi profil uporabnika
const updateUserProfile = async (req, res) => {
  const userId = req.user._id;
  const {
    firstName,
    lastName,
    username,
    email,
    password,
    profileImage,
    blockchainWallet,
    notifications,
  } = req.body;

  try {
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ne obstaja.',
      });
    }

    // Preveri ali nov username/email že obstaja (samo če se je spremenil)
    if (username && username !== user.username) {
      const existingUsername = await User.findOne({ username });
      if (existingUsername) {
        return res.status(400).json({
          success: false,
          message: 'Uporabniško ime je že zasedeno.',
        });
      }
    }

    if (email && email.toLowerCase() !== user.email.toLowerCase()) {
      const existingEmail = await User.findOne({ email: email.toLowerCase() });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: 'Email naslov je že v uporabi.',
        });
      }
    }

    // Posodobi samo polja, ki so poslana
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (username) user.username = username;
    if (email) user.email = email;
    if (password) user.password = password; // Hashanje bo opravljeno v pre-save hooku
    if (profileImage) user.profileImage = profileImage;
    if (blockchainWallet !== undefined) user.blockchainWallet = blockchainWallet;
    if (notifications) user.notifications = { ...user.notifications, ...notifications };

    await user.save();

    console.log(`User profile updated: ${user.email}`);

    const newToken = generateToken(user);
    setTokenCookie(res, newToken);

    res.status(200).json({
      success: true,
      message: 'Profil uspešno posodobljen.',
      token: newToken,
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImage: user.profileImage,
        blockchainWallet: user.blockchainWallet,
      },
    });
  } catch (error) {
    console.error('Error updating user profile:', error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email ali uporabniško ime že obstaja.',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju profila.',
    });
  }
};

/**
 * @openapi
 * /users/{userId}:
 *  delete:
 *   summary: Deletes a user by ID
 *   description: Deletes a user by its ID. Accessible only to admin users.
 *   tags: [Users]
 *   x-order: 60
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: userId
 *      in: path
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      required: true
 *      description: ID of the user to delete
 *      example: 69222118946b3cd4d6436016
 *   responses:
 *    '200':
 *     description: Successfully deleted user.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/SuccessMessage'
 *       example:
 *        success: true
 *        message: "User je bil uspešno izbrisan."
 *    '400':
 *     description: Bad Request, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        missing userId:
 *         value:
 *          success: false
 *          message: "ID userja je obvezen."
 *    '403':
 *     description: Forbidden - admin access only.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za izvedbo te akcije."
 *    '401':
 *     description: Unauthorized - user not logged in.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Nimate dovoljenja za ta dejanje."
 *    '404':
 *     description: Contact form not Found, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "User z ID-jem '735a62f5dc5d7968e6846914' ni bil najden."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        message: "Prislo je do napake pri brisanju userja."
 */

// DELETE: /api/:userId izbrise userja
const deleteUser = async (req, res) => {
  let userId = req.params.userId;
  if (!userId) {
    return res.status(400).json({ error: 'ID userja je obvezen.' });
  } else {
    try {
      let user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User ni bil najden.' });
      }

      const wasActive = user.status === 'active';

      await User.findByIdAndDelete(userId);

      // Posodobi analytics - decrement totalUsers
      await analyticsService.incrementField('totalUsers', -1);

      // If user was active, also decrement activeUsers
      if (wasActive) {
        await analyticsService.incrementField('activeUsers', -1);
      }

      console.log(`User ${userId} deleted, analytics updated (wasActive: ${wasActive})`);
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      console.error('Error deleting contact form:', error);
      res.status(500).json({ error: 'An error occurred while deleting the contact form.' });
    }
  }
};

/**
 * @openapi
 * /users/me/{artistId}:
 *  delete:
 *   summary: Delete artist from user's favorite list
 *   description: Removes an artist from the authenticated user's list of favorite artists.
 *   tags: [Users]
 *   x-order: 70
 *   security:
 *    - jwt: []
 *   parameters:
 *    - name: artistId
 *      in: path
 *      required: true
 *      schema:
 *       type: string
 *      description: ID of the artist to add to favorites
 *      example: 69222118946b3cd4d6436016
 *   responses:
 *    '200':
 *     description: Successfully removed artist from user's favorite list
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         data:
 *          type: string
 *          example: "Izvajalec odstranjen iz priljubljenih."
 *    '404':
 *     description: User not found.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Artist ni bil najden."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prislo je do napake pri odstranjevanju priljubljenega izvajalca."
 */

// DELETE: /api/users/me/:artistId
const removeFavoriteArtist = async (req, res) => {
  const { artistId } = req.params;
  const userId = req.user._id;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ne obstaja.',
      });
    }

    const artist = await Artist.findById(artistId);
    if (!artist) {
      return res.status(404).json({
        success: false,
        message: 'Izvajalec ne obstaja.',
      });
    }

    // Odstrani artista iz followedArtists
    user.followedArtists = user.followedArtists.filter(
      (id) => id.toString() !== artistId.toString(),
    );
    await user.save();

    // Odstrani userja iz followers artista
    artist.followers = artist.followers.filter((id) => id.toString() !== userId.toString());
    artist.followerCount = artist.followers.length;
    await artist.save();

    // Posodobi analytics - decrement follower count in topArtists
    await analyticsService.editTopArtistArray(artistId, -1);
    console.log(
      `User ${userId} unfollowed artist ${artistId}, analytics updated (new count: ${artist.followerCount})`,
    );

    res.status(200).json({
      success: true,
      message: 'Izvajalec odstranjen iz priljubljenih.',
    });
  } catch (error) {
    console.error('Error removing favorite artist:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri odstranjevanju.',
    });
  }
};

/**
 * @openapi
 * /users/me/wallet:
 *  put:
 *   summary: Update user's blockchain wallet address
 *   description: Updates the blockchain wallet address for the authenticated user.
 *   tags: [Users]
 *   x-order: 80
 *   security:
 *    - jwt: []
 *   requestBody:
 *    description: New blockchain wallet address
 *    required: true
 *    content:
 *     application/x-www-form-urlencoded:
 *      schema:
 *       type: object
 *       properties:
 *        blockchainWallet:
 *         type: string
 *         description: New blockchain wallet address (Ethereum format)
 *         example: 0x1234567890abcdef1234567890abcdef12345678
 *   responses:
 *    '200':
 *     description: Successfully updated blockchain wallet address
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
 *          example: "Blockchain denarnica uspešno povezana."
 *         data:
 *          type: object
 *          properties:
 *           blockchainWallet:
 *            type: string
 *            example: "0x1234567890abcdef1234567890abcdef12345678"
 *    '400':
 *     description: Invalid input data
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       examples:
 *        invalid address:
 *         value:
 *          success: false
 *          message: "Neveljaven Ethereum naslov denarnice."
 *        address in use:
 *         value:
 *          success: false
 *          message: "Ta denarnica je že povezana z drugim računom."
 *    '500':
 *     description: Server error
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Napaka pri posodabljanju denarnice."
 */

// PUT /api/users/me/wallet : posodobi blockchain wallet naslov
const updateBlockchainWallet = async (req, res) => {
  try {
    const userId = req.user._id;
    const { blockchainWallet } = req.body;

    // Validacija Ethereum naslova (če ni null)
    if (blockchainWallet && !/^0x[a-fA-F0-9]{40}$/.test(blockchainWallet)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven Ethereum naslov denarnice.',
      });
    }

    // Preveri če ta wallet že uporablja drug uporabnik
    if (blockchainWallet) {
      const existingUser = await User.findOne({
        blockchainWallet,
        _id: { $ne: userId },
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Ta denarnica je že povezana z drugim računom.',
        });
      }
    }

    // Posodobi uporabnika
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { blockchainWallet },
      { new: true, runValidators: true },
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'Uporabnik ni najden.',
      });
    }

    res.status(200).json({
      success: true,
      message: blockchainWallet
        ? 'Blockchain denarnica uspešno povezana.'
        : 'Blockchain denarnica odklopljena.',
      data: {
        blockchainWallet: updatedUser.blockchainWallet,
      },
    });
  } catch (error) {
    console.error('Error updating blockchain wallet:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju denarnice.',
    });
  }
};

export default {
  getAllUsers,
  getUserProfile,
  addFavoriteArtist,
  updateUserStatus,
  updateUserProfile,
  updateBlockchainWallet,
  deleteUser,
  removeFavoriteArtist,
};
