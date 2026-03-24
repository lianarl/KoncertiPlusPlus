import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let APP_URL;
if (process.env.NODE_ENV === 'production') {
  APP_URL = process.env.PROD_APP_URL || 'https://koncerti.live';
}
// je docker ali development
else {
  APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000';
}

/**
 * @openapi
 * components:
 *  schemas:
 *   Artist:
 *    type: object
 *    description: Schema for an artist in the system.
 *    properties:
 *     _id:
 *      type: string
 *      description: <b>Unique identifier</b> of artist
 *      example: 507f1f77bcf86cd799439011
 *     name:
 *      type: string
 *      description: <b>Name</b> of the artist
 *      minLength: 2
 *      maxLength: 64
 *      example: "The Beatles"
 *     image:
 *      type: string
 *      description: <b>Image URL</b> of the artist
 *      example: /img/default-avatar.png
 *     spotifyId:
 *      type: string
 *      description: <b>Spotify ID</b> of the artist
 *      example: "1dfeR4HaWDbWqFHLkxsg1d"
 *     genre:
 *      type: array
 *      description: <b>Genres</b> associated with the concert
 *      items:
 *       type: string
 *       description: <b>Genre</b> of the artist
 *       example: "rock"
 *       minItems: 1
 *      example: ["rock", "pop"]
 *     followers:
 *      type: array
 *      description: <b>List of followers</b> of the artist
 *      items:
 *       description: <b>Reference to the user</b>
 *       $ref: '#/components/schemas/User'
 *      minItems: 0
 *      example: [07f1f77bcf86cd799439012, 507f1f77bcf86cd799439013]
 *     followerCount:
 *      type: number
 *      description: <b>Number of followers</b> of the artist
 *      minimum: 0
 *      example: 1234
 *     featured:
 *      type: boolean
 *      description: <b>Indicates if the artist is featured</b>
 *      example: false
 *     createdBy:
 *      description: <b>Reference to the user who created the artist record</b>
 *      type: mongoose.Schema.Types.ObjectId
 *      $ref: '#/components/schemas/User'
 *     createdAt:
 *      type: string
 *      format: date-time
 *      description: <b>Creation date</b> of the artist record
 *      example: 2023-10-01T12:00:00Z
 *     updatedAt:
 *      type: string
 *      format: date-time
 *      description: <b>Last update date</b> of the artist record
 *      example: 2023-10-15T15:30:00Z
 *    required:
 *    - _id
 *    - name
 *    - image
 *    - createdAt
 *    - updatedAt
 *    - genre
 *    - followers
 *    - followerCount
 *    - featured
 *    - viewCount
 *    - createdBy
 *    - createdAt
 *    - updatedAt
 */

// shema izvajalca, glej artist.html artist_card.html
const artistSchema = new mongoose.Schema({
  name: {
    // ime izvajalca
    type: String,
    required: [true, 'Artist name is required'],
    trim: true,
    minlength: [2, 'Ime izvajalca mora imeti vsaj 2 znaka'],
    maxlength: [64, 'Ime izvajalca je predolgo'],
  },
  image: {
    // slika izvajalca
    type: String,
    default: `${APP_URL}/uploads/artists/default-artist.png`,
    required: [true, 'Slika izvajalca je obvezna'], // ce ni obvezna das default: "/img/default-avatar.png",
  },
  spotifyId: String, // Spotify ID izvajalca
  // sifrant, mix zanrov je lahko, array nrdi
  genre: {
    // zanr izvajalca, ce bomo rabli kasneje
    type: [String],
    trim: true,
    lowercase: true,
    maxlength: [32, 'Zanr je predolg'],
  },
  // ce samo stevilo je ok, cene podvjajaj podatke
  followers: [
    // izvajalcevi sledilci
    {
      type: mongoose.Schema.Types.ObjectId, // referenca na uporabnika (odvisna zbirka)
      ref: 'User',
    },
  ],
  followerCount: {
    // stevilo sledilcev
    type: Number,
    default: 0,
    min: 0,
  },
  featured: {
    // ali je artist izpostavljen na index.html
    type: Boolean,
    default: false,
  },
  createdBy: {
    // referenca na uporabnika ki je ustvaril artista (nek admin)
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    // datum kdaj je bil dodan izvajalec
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    // datum zadnje posodobitve izvajalca
    type: Date,
    default: Date.now,
  },
});

// posodobi datum zadnje posodobitve
artistSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// STATIC METHOD: get paginated artists
artistSchema.statics.getPaginated = async function ({ offset, limit, search }) {
  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { genre: { $regex: search, $options: 'i' } },
    ];
  }

  const [artists, totalCount] = await Promise.all([
    this.find(query)
      .populate('createdBy', 'username email')
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
  ]);

  return { artists, totalCount };
};

export default mongoose.model('Artist', artistSchema, 'artists'); // ime modela je Artist ime zbirke (collection v mongo bazi) pa artists
