import mongoose from 'mongoose';
import analyticsService from '../services/analytics.js';
import Analytics from '../models/analytics.js';

/**
 * @openapi
 * /analytics/cumulative:
 *  get:
 *   summary: Get cumulative analytics
 *   description: Retrieve cumulative analytics data including users, concerts, artists, tickets, and revenue
 *   tags: [Analytics]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Successfully retrieved analytics
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         _id:
 *          type: string
 *         date:
 *          type: string
 *          format: date-time
 *         totalUsers:
 *          type: integer
 *          example: 1500
 *         activeUsers:
 *          type: integer
 *          example: 450
 *         totalConcerts:
 *          type: integer
 *          example: 50
 *         activeConcerts:
 *          type: integer
 *          example: 25
 *         totalArtists:
 *          type: integer
 *          example: 30
 *         ticketsSold:
 *          type: integer
 *          example: 5000
 *         revenue:
 *          type: number
 *          example: 125000.50
 *         timeframe:
 *          type: string
 *          example: "cumulative"
 *         topConcerts:
 *          type: array
 *          items:
 *           type: object
 *           properties:
 *            name:
 *             type: string
 *            count:
 *             type: integer
 *         topArtists:
 *          type: array
 *          items:
 *           type: object
 *           properties:
 *            name:
 *             type: string
 *            count:
 *             type: integer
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
const getCumulativeAnalytics = async (req, res) => {
  try {
    let analyticsData = await analyticsService.getCumulativeAnalytics();

    // Populate artists and concerts for topArtists and topConcerts
    analyticsData = await Analytics.findById(analyticsData._id)
      .populate({
        path: 'topArtists.artist',
        select: 'name image',
      })
      .populate({
        path: 'topConcerts.concert',
        select: 'title date location',
      });

    // Format response to match frontend expectations
    const response = {
      _id: analyticsData._id,
      date: analyticsData.date,
      totalUsers: analyticsData.totalUsers,
      activeUsers: analyticsData.activeUsers,
      totalConcerts: analyticsData.totalConcerts,
      activeConcerts: analyticsData.activeConcerts,
      totalArtists: analyticsData.totalArtists,
      ticketsSold: analyticsData.ticketsSold,
      revenue: analyticsData.revenue,
      timeframe: analyticsData.timeframe,
      topConcerts: analyticsData.topConcerts
        .sort((a, b) => b.ticketsSold - a.ticketsSold)
        .slice(0, 5)
        .map((entry) => ({
          name: entry.concert?.title || 'Unknown Concert',
          count: entry.ticketsSold,
        })),
      topArtists: analyticsData.topArtists
        .sort((a, b) => b.followers - a.followers)
        .slice(0, 5)
        .map((entry) => ({
          name: entry.artist?.name || 'Unknown Artist',
          count: entry.followers,
        })),
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching cumulative analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * @openapi
 * /analytics/{timeframe}:
 *  get:
 *   summary: Get analytics for a specific timeframe
 *   description: Retrieve analytics data for a specific timeframe (daily, weekly, monthly)
 *   tags: [Analytics]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: timeframe
 *      required: true
 *      description: Timeframe for analytics (daily, weekly, monthly)
 *      schema:
 *       type: string
 *       enum: [daily, weekly, monthly]
 *   responses:
 *    '200':
 *     description: Successfully retrieved analytics for the specified timeframe
 *     content:
 *      application/json:
 *       schema:
 *        type: array
 *        items:
 *         type: object
 *         properties:
 *          _id:
 *           type: string
 *          date:
 *           type: string
 *           format: date-time
 *          totalUsers:
 *           type: integer
 *          activeUsers:
 *           type: integer
 *          totalConcerts:
 *           type: integer
 *          activeConcerts:
 *           type: integer
 *          totalArtists:
 *           type: integer
 *          ticketsSold:
 *           type: integer
 *          revenue:
 *           type: number
 *          timeframe:
 *           type: string
 *          topConcerts:
 *           type: array
 *           items:
 *            type: object
 *            properties:
 *             name:
 *              type: string
 *             count:
 *              type: integer
 *          topArtists:
 *           type: array
 *           items:
 *            type: object
 *            properties:
 *             name:
 *              type: string
 *             count:
 *              type: integer
 *    '400':
 *     description: Bad Request - invalid timeframe parameter.
 *     content:
 *      application/json:
 *       schema:
 *        $ref: '#/components/schemas/ErrorMessage'
 *       example:
 *        success: false
 *        message: "Invalid timeframe. Must be daily, weekly, or monthly."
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

const getTimeframeAnalytics = async (req, res) => {
  try {
    const { timeframe } = req.params;

    if (!['daily', 'weekly', 'monthly'].includes(timeframe)) {
      return res
        .status(400)
        .json({ error: 'Invalid timeframe. Must be daily, weekly, or monthly.' });
    }

    const analyticsData = await Analytics.find({ timeframe })
      .sort({ date: -1 })
      .limit(30)
      .populate({
        path: 'topArtists.artist',
        select: 'name image',
      })
      .populate({
        path: 'topConcerts.concert',
        select: 'title date location',
      });

    res.json(analyticsData);
  } catch (error) {
    console.error(`Error fetching ${req.params.timeframe} analytics:`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export default {
  getCumulativeAnalytics,
  getTimeframeAnalytics,
};
