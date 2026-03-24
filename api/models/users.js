import mongoose from 'mongoose';
import bcrypt from 'bcryptjs'; // kriptiranje gesel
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
 *   User:
 *    type: object
 *    description: Schema for a user in the system.
 *    properties:
 *     _id:
 *      type: string
 *      description: <b>Unique identifier</b> of user
 *      example: 507f1f77bcf86cd799439011
 *     email:
 *      type: string
 *      description: <b>Email address</b> of user
 *      example: user@gmail.com
 *     username:
 *      type: string
 *      description: <b>Username</b> of user
 *      minLength: 3
 *      maxLength: 30
 *      example: user123
 *     passwordHash:
 *      type: string
 *      description: <b>Password hash</b> of user
 *      minLength: 8
 *      maxLength: 100
 *      example: password123
 *     firstName:
 *      type: string
 *      description: <b>First name</b> of user
 *      minLength: 2
 *      maxLength: 50
 *      example: Janez
 *     lastName:
 *      type: string
 *      description: <b>Last name</b> of user
 *      minLength: 2
 *      maxLength: 50
 *      example: Drnovšek
 *     profileImage:
 *      type: string
 *      description: <b>Profile image URL</b> of user
 *      example: /img/default-avatar.png
 *     role:
 *      type: string
 *      description: <b>Role</b> of user in the system
 *      enum: [user, admin, guest]
 *      example: user
 *     status:
 *      type: string
 *      description: <b>Status</b> of user in the system
 *      enum: [active, blocked, pending]
 *      example: user
 *     blockchainWallet:
 *      type: string
 *      description: <b>Blockchain wallet address</b> of user
 *      example: 0x1234567890abcdef1234567890abcdef12345678
 *     spotifyIntegration:
 *      type: object
 *      description: <b>Spotify integration details</b> of user
 *      properties:
 *       spotifyConnected:
 *        type: boolean
 *        description: <b>Indicates if Spotify is connected</b>
 *        example: false
 *       spotifyAccessToken:
 *        type: string
 *        description: <b>Spotify access token</b>
 *        example: someAccessToken
 *       spotifyRefreshToken:
 *        type: string
 *        description: <b>Spotify refresh token</b>
 *        example: someRefreshToken
 *       spotifyUserId:
 *        type: string
 *        description: <b>Spotify user ID</b>
 *        example: spotifyUserId123
 *       accessTokenExpiresAt:
 *        type: string
 *        format: date-time
 *        description: <b>Access token expiration date</b>
 *        example: 2024-12-31T23:59:59Z
 *       topArtists:
 *        type: array
 *        description: <b>List of top Spotify artists</b> of user
 *        minItems: 0
 *        items:
 *         type: object
 *         properties:
 *          spotifyId:
 *           type: string
 *           description: <b>Spotify artist ID</b>
 *           example: artistSpotifyId123
 *          name:
 *           type: string
 *           description: <b>Artist name</b>
 *           example: Artist Name
 *          genres:
 *           type: array
 *           description: <b>Genres of the artist</b>
 *           items:
 *            type: string
 *           example: [pop, rock]
 *          image:
 *           type: string
 *           description: <b>Artist image URL</b>
 *           example: https://example.com/artist-image.jpg
 *          popularity:
 *           type: integer
 *           description: <b>Popularity score of the artist</b>
 *           example: 85
 *        example:
 *         - spotifyId: artistSpotifyId123
 *           name: Artist Name
 *           genres: [pop, rock]
 *           image: https://example.com/artist-image.jpg
 *           popularity: 85
 *     notifications:
 *      type: object
 *      description: <b>Notification settings</b> of user
 *      properties:
 *       concerts:
 *        type: boolean
 *        description: <b>Concert notifications</b>
 *        example: false
 *       artists:
 *        type: boolean
 *        description: <b>Artist notifications</b>
 *        example: false
 *       promotions:
 *        type: boolean
 *        description: <b>Promotions notifications</b>
 *        example: false
 *      example:
 *       concerts: false
 *       artists: false
 *       promotions: false
 *     loyaltyPoints:
 *      type: integer
 *      description: <b>Loyalty points</b> of user
 *      minimum: 0
 *      example: 0
 *     followedArtists:
 *      type: array
 *      description: <b>List of references on followed artists</b> by user
 *      minItems: 0
 *      items:
 *       $ref: '#/components/schemas/Artist'
 *      example: [07f1f77bcf86cd799439012, 507f1f77bcf86cd799439013]
 *     favoriteConcerts:
 *      type: array
 *      description: <b>List of references on favorite concerts</b> of user
 *      minItems: 0
 *      items:
 *       $ref: '#/components/schemas/Concert'
 *      example: [607f1f77bcf86cd799439014, 707f1f77bcf86cd799439015]
 *     accountSecurity:
 *      type: object
 *      description: <b>Account security details</b> of user
 *      properties:
 *       emailVerified:
 *        type: boolean
 *        description: <b>Indicates if email is verified</b>
 *        example: false
 *       emailVerificationToken:
 *        type: string
 *        description: <b>Email verification token</b>
 *        example: someEmailVerificationToken
 *       emailVerificationExpires:
 *        type: string
 *        format: date-time
 *        description: <b>Email verification token expiration date</b>
 *        example: 2024-01-31T23:59:59Z
 *       passwordResetToken:
 *        type: string
 *        description: <b>Password reset token</b>
 *        example: somePasswordResetToken
 *       passwordResetExpires:
 *        type: string
 *        format: date-time
 *        description: <b>Password reset token expiration date</b>
 *        example: 2024-01-31T23:59:59Z
 *      example:
 *       emailVerified: false
 *       emailVerificationToken: someEmailVerificationToken
 *       emailVerificationExpires: 2024-01-31T23:59:59Z
 *       passwordResetToken: somePasswordResetToken
 *       passwordResetExpires: 2024-01-31T23:59:59Z
 *     createdAt:
 *      type: string
 *      format: date-time
 *      description: <b>Creation date</b> of user
 *      example: 2024-01-01T12:00:00Z
 *     updatedAt:
 *      type: string
 *      format: date-time
 *      description: <b>Last update date</b> of user
 *      example: 2024-01-15T12:00:00Z
 *    required:
 *    - _id
 *    - email
 *    - username
 *    - password
 *    - firstName
 *    - lastName
 *    - role
 *    - status
 *    - notifications
 *    - loyaltyPoints
 *    - followedArtists
 *    - favoriteConcerts
 *    - createdAt
 *    - updatedAt
 */

// shema uporabnika, pomembna verjetno za prijavo, registracijo, vlogo (admin, user), itd., potem se pri profilu uporabnika, glej profile.html
const userSchema = new mongoose.Schema({
  email: {
    // email uporabnika
    type: String,
    required: [true, 'Email je obvezen'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Prosimo, vnesite veljaven email'],
  },
  username: {
    // uporabniško ime
    type: String,
    required: [true, 'Uporabniško ime je obvezno'],
    unique: true,
    trim: true,
    minlength: [3, 'Uporabniško ime mora imeti vsaj 3 znake'],
    maxlength: [30, 'Uporabniško ime je predolgo'],
    match: [
      /^[a-zA-Z0-9_.]+$/,
      'Uporabniško ime lahko vsebuje samo črke, številke, podčrtaje in pike',
    ],
  },
  // preimenuj password hash, + nakljucna vrednost
  // to je hashirano geslo glej dol funkcijo bycrypt, ona že doda sol ne rabis hranit posebej
  password: {
    // geslo
    type: String,
    required: [true, 'Geslo je obvezno'],
    minlength: [8, 'Geslo mora imeti vsaj 8 znakov'],
    maxlength: [100, 'Geslo je predolgo'],
  },
  firstName: {
    // ime
    type: String,
    required: [true, 'First name je obvezen'],
    trim: true,
    minlength: [2, 'First name must be at least 2 characters'],
    maxlength: [50, 'First name is too long'],
  },
  lastName: {
    // priimek
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    minlength: [2, 'Last name must be at least 2 characters'],
    maxlength: [50, 'Last name is too long'],
  },
  // lhku pustis tako in mas prek poti
  profileImage: {
    // slika profila
    type: String,
    default: `${APP_URL}/uploads/users/default-avatar.png`, // privzeta slika profila, moramo sed dodati to sliko v nek direktorij, kjer hranimo slike uporabnikov
  },
  role: {
    // vloga uporabnika
    type: String,
    enum: ['user', 'admin', 'guest'],
    default: 'user',
  },
  status: {
    // status uporabnika
    type: String,
    enum: ['active', 'blocked', 'pending'],
    default: 'pending',
  },
  blockchainWallet: {
    // naslov blockchain denarnice
    type: String,
    default: null,
    validate: {
      validator: function (v) {
        return !v || /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: 'Invalid Ethereum wallet address',
    },
  },
  // spotify povezava
  spotifyIntegration: {
    spotifyConnected: { type: Boolean, default: false },
    spotifyUserId: String,
    accessToken: String,
    refreshToken: String,
    tokenExpiry: Date,
    topArtists: [
      {
        spotifyId: String,
        name: String,
        genres: [String],
        image: String,
        popularity: Number,
      },
    ],
  },
  notifications: {
    // nastavitve obvestil, glej registr.html
    concerts: { type: Boolean, default: false }, // obvestila o koncertih
    artists: { type: Boolean, default: false }, // obvestila o izvajalcih
    promotions: { type: Boolean, default: false }, // obvestila o posebnih ponudbah
  },
  loyaltyPoints: {
    // tocke zvestobe
    type: Number,
    default: 0,
    min: 0,
  },
  followedArtists: [
    // tabela z referencami izvajalcev ki jim sledi uporabnik
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist',
    },
  ],
  favoriteConcerts: [
    // tabela z referencami koncertov ki jih ima uporabnik rad
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Concert',
    },
  ],
  /*
  emailVerified: {
    // ali je email potrjen
    type: Boolean,
    default: false,
  },
  emailVerificationToken: String, // token za potrditev emaila
  emailVerificationExpires: Date, // veljavnost tokena za potrditev emaila
  passwordResetToken: String, // token za ponastavitev gesla
  passwordResetExpires: Date, // veljavnost tokena za ponastavitev gesla
  // do tle objekt */
  accountSecurity: {
    // Potrditev e-pošte
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
  },
  createdAt: {
    // datum kreiranja uporabnika
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    // datum zadnje posodobitve uporabnika
    type: Date,
    default: Date.now,
  },
});

// hash gesla pred shranjevanjem
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// posodobi datum zadnje posodobitve
userSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// primerja geslo
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// STATIC METHOD: get paginated users
userSchema.statics.getPaginatedUsers = async function ({ offset, limit, status, search }) {
  const query = {};

  if (status) {
    query.status = status;
  }

  // Search by username, email, firstName, or lastName
  if (search) {
    query.$or = [
      { username: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, totalCount] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 }) // najnovejši najprej
      .skip(offset)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
  ]);

  return { users, totalCount };
};

// tega ne vrača nazaj
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  if (obj.accountSecurity) {
    delete obj.accountSecurity.emailVerificationToken;
    delete obj.accountSecurity.passwordResetToken;
  }
  return obj;
};

export default mongoose.model('User', userSchema, 'users'); // ime modela je User ime zbirke (collection v mongo bazi) pa users
