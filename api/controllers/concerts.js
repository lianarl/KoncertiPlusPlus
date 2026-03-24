import Concert from '../models/concerts.js';
import Analytics from '../models/analytics.js';
import analyticsService from '../services/analytics.js';

/**
 * @openapi
 * /concerts:
 *  get:
 *   summary: Get all concerts
 *   description: Retrieve paginated list of all concerts with optional filters (admin only)
 *   tags: [Concerts2]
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
 *      example: "Rock"
 *    - in: query
 *      name: status
 *      schema:
 *       type: string
 *       enum: [active, inactive, cancelled]
 *      example: "active"
 *   responses:
 *    '200':
 *     description: Successfully retrieved concerts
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
 *         pagination:
 *          type: object
 *          properties:
 *           total:
 *            type: integer
 *           page:
 *            type: integer
 *           totalPages:
 *            type: integer
 */

// Controller functions for concerts

// GET /api/concerts - get all concerts (admin)
const getAllConcerts = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 30;
    const search = req.query.search || '';
    const status = req.query.status || '';

    const offset = (page - 1) * limit;

    const { concerts, totalCount } = await Concert.getPaginated({
      offset,
      limit,
      search,
      status,
    });

    res.status(200).json({
      success: true,
      data: concerts,
      pagination: {
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching concerts:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri pridobivanju koncertov.',
    });
  }
};

/**
 * @openapi
 * /concerts:
 *  post:
 *   summary: Create a new concert
 *   description: Create a new concert (admin only)
 *   tags: [Concerts2]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       $ref: '#/components/schemas/Concert'
 *   responses:
 *    '201':
 *     description: Concert created successfully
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
 *          example: "Koncert uspešno ustvarjen."
 *         data:
 *          $ref: '#/components/schemas/Concert'
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prišlo je do napake pri ustvarjanju koncerta."
 */

// POST /api/concerts - create concert (admin)
const createConcert = async (req, res) => {
  try {
    const concertData = {
      ...req.body,
      createdBy: req.user._id,
    };

    const concert = await Concert.create(concertData);

    // Posodobi analytics - increment totalConcerts
    await analyticsService.incrementField('totalConcerts', 1);

    // If concert is active and in future, increment activeConcerts
    if (concert.status === 'active' && new Date(concert.date) >= new Date()) {
      await analyticsService.incrementField('activeConcerts', 1);
    }

    console.log(`Concert ${concert._id} created, analytics updated`);

    res.status(201).json({
      success: true,
      message: 'Koncert uspešno ustvarjen.',
      data: concert,
    });
  } catch (error) {
    console.error('Error creating concert:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Prišlo je do napake pri ustvarjanju koncerta.',
    });
  }
};

/**
 * @openapi
 * /concerts/{concertId}:
 *  put:
 *   summary: Update a concert
 *   description: Update an existing concert by ID (admin only)
 *   tags: [Concerts2]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: concertId
 *      required: true
 *      schema:
 *       type: string
 *      example: "64a1f0c2b5e4c2a1d2e3f4g5"
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       $ref: '#/components/schemas/Concert'
 *   responses:
 *    '200':
 *     description: Concert updated successfully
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
 *          example: "Koncert uspešno posodobljen."
 *         data:
 *          $ref: '#/components/schemas/Concert'
 *    '404':
 *     description: Concert not found, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Koncert ni bil najden."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prišlo je do napake pri posodabljanju koncerta."
 */

// PUT /api/concerts/:concertId - update concert (admin)
const updateConcert = async (req, res) => {
  try {
    const { concertId } = req.params;

    const concert = await Concert.findByIdAndUpdate(concertId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni bil najden.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Koncert uspešno posodobljen.',
      data: concert,
    });
  } catch (error) {
    console.error('Error updating concert:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Prišlo je do napake pri posodabljanju koncerta.',
    });
  }
};

/**
 * @openapi
 * /concerts/{concertId}:
 *  delete:
 *   summary: Delete a concert
 *   description: Delete an existing concert by ID (admin only)
 *   tags: [Concerts2]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: concertId
 *      required: true
 *      schema:
 *       type: string
 *      example: "64a1f0c2b5e4c2a1d2e3f4g5"
 *   responses:
 *    '200':
 *     description: Concert deleted successfully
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
 *          example: "Koncert uspešno izbrisan."
 *    '404':
 *     description: Concert not found, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Koncert ni bil najden."
 *    '500':
 *     description: Server error, with error message.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Prišlo je do napake pri brisanju koncerta."
 */

// DELETE /api/concerts/:concertId - delete concert (admin)
const deleteConcert = async (req, res) => {
  try {
    const { concertId } = req.params;

    const concert = await Concert.findById(concertId);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni bil najden.',
      });
    }

    // Check if concert was active (future date and active status)
    const wasActive = concert.status === 'active' && new Date(concert.date) >= new Date();

    // Delete concert
    await Concert.findByIdAndDelete(concertId);

    // Posodobi analytics - decrement totalConcerts
    await analyticsService.incrementField('totalConcerts', -1);

    // If was active, also decrement activeConcerts
    if (wasActive) {
      await analyticsService.incrementField('activeConcerts', -1);
    }

    // Odstrani koncert iz topConcerts v analytics
    const analytics = await Analytics.findOne({ timeframe: 'cumulative' });
    if (analytics && analytics.topConcerts) {
      analytics.topConcerts = analytics.topConcerts.filter(
        (entry) => entry.concert.toString() !== concertId.toString(),
      );
      await analytics.save();
    }

    console.log(`Concert ${concertId} deleted, analytics updated (wasActive: ${wasActive})`);

    res.status(200).json({
      success: true,
      message: 'Koncert uspešno izbrisan.',
    });
  } catch (error) {
    console.error('Error deleting concert:', error);
    res.status(500).json({
      success: false,
      message: 'Prišlo je do napake pri brisanju koncerta.',
    });
  }
};

export default {
  getAllConcerts,
  createConcert,
  updateConcert,
  deleteConcert,
};
