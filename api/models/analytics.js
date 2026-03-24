import mongoose from 'mongoose';

/**
 * @openapi
 * components:
 *  schemas:
 *   Analytics:
 *    type: object
 *    description: Schema for a analytics.
 *    properties:
 *     _id:
 *      type: string
 *      description: <b>Unique identifier</b> of analytics
 *      example: 507f1f77bcf86cd799439011
 *     date:
 *      type: string
 *      format: date-time
 *      description: <b>Date</b> for which the analytics data is recorded
 *      example: 2023-10-20T00:00:00Z
 *     totalUsers:
 *      type: integer
 *      description: <b>Total number of users</b> in the system
 *      minimum: 0
 *      example: 1500
 *     activeUsers:
 *      type: integer
 *      description: <b>Number of active users</b> in the system
 *      minimum: 0
 *      example: 300
 *     totalConcerts:
 *      type: integer
 *      description: <b>Total number of concerts</b> in the system
 *      minimum: 0
 *      example: 200
 *     activeConcerts:
 *      type: integer
 *      description: <b>Number of active concerts</b> in the last month
 *      minimum: 0
 *      example: 50
 *     totalArtists:
 *      type: integer
 *      description: <b>Total number of artists</b> in the system
 *      minimum: 0
 *      example: 100
 *     ticketsSold:
 *      type: integer
 *      description: <b>Total number of tickets sold</b> in the system
 *      minimum: 0
 *      example: 5000
 *     revenue:
 *      type: number
 *      description: <b>Total revenue</b> in the system
 *      minimum: 0
 *      example: 100000.50
 *     timeframe:
 *      type: string
 *      description: <b>Timeframe</b> for which the analytics data is recorded
 *      enum: [daily, weekly, monthly, cumulative]
 *      example: daily
 *     topConcerts:
 *      type: array
 *      description: <b>List of top concerts</b> with tickets sold
 *      items:
 *       type: object
 *       properties:
 *        concert:
 *         description: <b>Reference to the concert</b>
 *         $ref: '#/components/schemas/Concert'
 *        ticketsSold:
 *         type: Number
 *         description: <b>Number of tickets sold</b> for the concert
 *         minimum: 0
 *       example:
 *        concert: 507f1f77bcf86cd799439012
 *        ticketsSold: 250
 *     topArtists:
 *      type: array
 *      description: <b>List of top artists</b> of analytics
 *      items:
 *       type: object
 *       properties:
 *        artist:
 *         description: <b>Reference to the artist</b>
 *         $ref: '#/components/schemas/Artist'
 *        followers:
 *         type: Number
 *         description: <b>Number of followers</b> of the artist
 *         minimum: 0
 *       example:
 *        artist: 507f1f77bcf86cd799439013
 *        followers: 1234
 *    required:
 *    - _id
 *    - date
 *    - totalUsers
 *    - activeUsers
 *    - totalConcerts
 *    - activeConcerts
 *    - totalArtists
 *    - ticketsSold
 *    - revenue
 *    - timeframe
 *    - topConcerts
 *    - topArtists
 */

// shema za analiticne podatke o uporabi aplikacije glej admi_dashboard.html
const analyticSchema = new mongoose.Schema({
  date: {
    // datum za katerega so podatki
    type: Date,
    required: true,
    unique: true,
    default: Date.now,
  },
  totalUsers: {
    // stevilo aktivnih uporabnikov glej admin_user_list.html
    type: Number,
    default: 0,
    min: 0,
  },
  activeUsers: {
    // stevilo aktivnih uporabnikov glej admin_user_list.html
    type: Number,
    default: 0,
    min: 0,
  },
  totalConcerts: {
    // skupno stevilo koncertov glej admin_concert_list.html
    type: Number,
    default: 0,
    min: 0,
  },
  activeConcerts: {
    // stevilo koncertov ki so se zgodili v zadnjem mesecu glej admin_concert_list.html
    type: Number,
    default: 0,
    min: 0,
  },
  totalArtists: {
    // stevilo aktivnih izvajalcev glej admin_artist_list.html
    type: Number,
    default: 0,
    min: 0,
  },
  ticketsSold: {
    // skupno stevilo prodanih vstopnic glej admin_tickets_sold.html
    type: Number,
    default: 0,
    min: 0,
  },
  revenue: {
    // skupni prihodki glej admin_dashboard.html
    type: Number,
    default: 0,
    min: 0,
  },
  timeframe: {
    // casovno obdobje za katerega so podatki
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'cumulative'],
    default: 'daily',
  },
  topConcerts: [
    // tabela objektov z referencami na najbolj priljubljene koncerte in stevilo prodanih vstopnic glej admin_concert_list.html
    {
      concert: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Concert',
      },
      ticketsSold: Number,
    },
  ],
  topArtists: [
    // tabela objektov z referencami na najbolj priljubljene izvajalce in stevilo sledilcev glej admin_artist_list.html
    {
      artist: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Artist',
      },
      followers: Number,
    },
  ],
});

export default mongoose.model('Analytic', analyticSchema, 'analytics'); // ime modela je Analytic ime zbirke (collection v mongo bazi) pa analytics
