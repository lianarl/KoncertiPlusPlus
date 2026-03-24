import { Router } from 'express';
const router = Router();
import {
  getAllArtists,
  getArtistById,
  createArtist,
  updateArtist,
  deleteArtist,
  followArtist,
  unfollowArtist,
  getArtistsPaginated,
  getFollowedArtists,
  getArtistNames,
} from '../controllers/artistsController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { uploadArtist } from '../middleware/uploads.js';

// GET /api/artists/followed
router.get('/followed', protect, restrictTo('admin', 'user'), getFollowedArtists);

// GET /api/artists/names
router.get('/names', getArtistNames);

// GET /api/artists
router.get('/page', getArtistsPaginated);

// PUT /api/artists/:artistId/follow
router.put('/:artistId/follow', protect, restrictTo('admin', 'user'), followArtist);

// PUT /api/artists/:artistId/unfollow
router.put('/:artistId/unfollow', protect, restrictTo('admin', 'user'), unfollowArtist);

/**
 * @openapi
 * /artists:
 *  get:
 *   summary: Retrieve all artists
 *   description: Get a list of all artists in the database
 *   tags: [Artists]
 *   responses:
 *    200:
 *     description: List of artists retrieved successfully
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         count:
 *          type: number
 *          example: 10
 *         data:
 *          type: array
 *          items:
 *           $ref: '#/components/schemas/Artist'
 *    500:
 *     description: Server error
 */
router.get('/', getAllArtists);

/**
 * @openapi
 * /artists/{id}:
 *  get:
 *   summary: Get a single artist by ID
 *   description: Retrieve detailed information about a specific artist
 *   tags: [Artists]
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      description: Artist ID
 *      schema:
 *       type: string
 *   responses:
 *    200:
 *     description: Artist retrieved successfully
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
 *    404:
 *     description: Artist not found
 *    500:
 *     description: Server error
 */
router.get('/:id', getArtistById);

/**
 * @openapi
 * /artists:
 *  post:
 *   summary: Create a new artist
 *   description: Add a new artist to the database
 *   tags: [Artists]
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       required:
 *        - name
 *       properties:
 *        name:
 *         type: string
 *         example: "The Beatles"
 *        image:
 *         type: string
 *         example: "/img/artists/beatles.jpg"
 *        genre:
 *         type: array
 *         items:
 *          type: string
 *         example: ["rock", "pop"]
 *        spotifyId:
 *         type: string
 *         example: "1dfeR4HaWDbWqFHLkxsg1d"
 *   responses:
 *    201:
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
 *    200:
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
 *    400:
 *     description: Invalid request body
 *    500:
 *     description: Server error
 */
router.post('/', uploadArtist.single('image'), createArtist);

/**
 * @openapi
 * /artists/{id}:
 *  put:
 *   summary: Update an existing artist
 *   description: Modify artist details
 *   tags: [Artists]
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      description: Artist ID
 *      schema:
 *       type: string
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        name:
 *         type: string
 *         example: "The Beatles"
 *        image:
 *         type: string
 *         example: "/img/artists/beatles.jpg"
 *        genre:
 *         type: array
 *         items:
 *          type: string
 *         example: ["rock", "pop"]
 *        spotifyId:
 *         type: string
 *         example: "1dfeR4HaWDbWqFHLkxsg1d"
 *   responses:
 *    200:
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
 *    404:
 *     description: Artist not found
 *    500:
 *     description: Server error
 */
router.put('/:id', updateArtist);

/**
 * @openapi
 * /artists/{id}:
 *  delete:
 *   summary: Delete an artist
 *   description: Remove an artist from the database
 *   tags: [Artists]
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      description: Artist ID
 *      schema:
 *       type: string
 *   responses:
 *    200:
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
 *    404:
 *     description: Artist not found
 *    500:
 *     description: Server error
 */
router.delete('/:id', deleteArtist);

export default router;

/*const artistsRouter = Router();
import artistsController from '../controllers/artists.js';
import { protect, restrictTo } from '../middleware/auth.js';

// Admin routes
artistsRouter.get('/', protect, restrictTo('admin'), artistsController.getAllArtists);
artistsRouter.post('/', protect, restrictTo('admin'), artistsController.createArtist);
artistsRouter.put('/:artistId', protect, restrictTo('admin'), artistsController.updateArtist);
artistsRouter.delete('/:artistId', protect, restrictTo('admin'), artistsController.deleteArtist);

export default artistsRouter;*/
