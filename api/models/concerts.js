import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

/**
 * @openapi
 * components:
 *  schemas:
 *   Concert:
 *    type: object
 *    description: Schema for a concert in the system.
 *    properties:
 *     _id:
 *      type: string
 *      description: <b>Unique identifier</b> of concert
 *      example: 507f1f77bcf86cd799439015
 *     title:
 *      type: string
 *      description: <b>Title</b> of the concert
 *      minLength: 3
 *      maxLength: 200
 *      example: "Rock Festival 2024"
 *     description:
 *      type: string
 *      description: <b>Description</b> of the concert
 *      minLength: 10
 *      maxLength: 5000
 *      example: "Join us for an unforgettable night of rock music featuring top bands from around the world..."
 *     program:
 *      type: string
 *      description: <b>Program</b> of the concert
 *      maxLength: 10000
 *      example: "Opening act at 7 PM, main performance at 8 PM, encore at 10 PM"
 *     image:
 *      type: array
 *      description: <b>List of image URLs</b> of the concert
 *      items:
 *       type: string
 *       description: <b>Image URL</b> of the concert
 *       example: "/img/concerts/rock-festival-2024.jpg"
 *      minItems: 1
 *      example: ["/img/concerts/rock-festival-2024.jpg", "/img/concerts/rock-festival-2024-2.jpg"]
 *     artists:
 *      type: array
 *      description: <b>List of artists</b> performing at the concert
 *      items:
 *       description: <b>Reference to the artist</b>
 *       $ref: '#/components/schemas/Artist'
 *      minItems: 1
 *     date:
 *      type: string
 *      format: date-time
 *      description: <b>Date and time</b> of the concert
 *      example: 2024-08-15T20:00:00Z
 *     venue:
 *      type: object
 *      description: <b>Venue details</b> of the concert
 *      properties:
 *       name:
 *        type: string
 *        description: <b>Name</b> of the venue
 *        example: "Madison Square Garden"
 *       address:
 *        type: string
 *        description: <b>Address</b> of the venue
 *        example: "4 Pennsylvania Plaza, New York, NY 10001"
 *       city:
 *        type: string
 *        description: <b>City</b> of the venue
 *        example: "New York"
 *       country:
 *        type: string
 *        description: <b>Country</b> of the venue
 *        example: "Slovenia"
 *       coordinates:
 *        type: object
 *        description: <b>Geographical coordinates</b> of the venue
 *        properties:
 *         lat:
 *          type: number
 *          description: <b>Latitude</b> of the venue
 *          minimum: -90
 *          maximum: 90
 *          example: 40.7505
 *         lng:
 *          type: number
 *          description: <b>Longitude</b> of the venue
 *          minimum: -180
 *          maximum: 180
 *          example: -73.9934
 *      example:
 *       name: "Madison Square Garden"
 *       address: "4 Pennsylvania Plaza, New York, NY 10001"
 *       city: "New York"
 *       country: "USA"
 *       coordinates:
 *        lat: 40.7505
 *        lng: -73.9934
 *     genre:
 *      type: array
 *      description: <b>Genres</b> associated with the concert
 *      items:
 *       type: string
 *       description: <b>Genre</b> of the artist
 *       example: "rock"
 *       minItems: 1
 *      example: ["rock", "pop"]
 *     ticketTypes:
 *      type: array
 *      description: <b>List of objects ticket types</b> available for the concert
 *      items:
 *       type: object
 *       properties:
 *        type:
 *         type: string
 *         description: <b>Name</b> of tecket type
 *         enum: [standard, vip, standing, seated]
 *         example: "VIP"
 *        price:
 *         type: number
 *         description: <b>Price</b> of the ticket type
 *         minimum: 0
 *         example: 50.0
 *        available:
 *         type: number
 *         description: <b>Available tickets</b> of the ticket type
 *         minimum: 0
 *         example: 100
 *        total:
 *         type: number
 *         description: <b>Total tickets</b> of the ticket type
 *         minimum: 1
 *         example: 200
 *       example:
 *        type: vip
 *        price: 50.0
 *        available: 100
 *        total: 200
 *      example:
 *       - type: vip
 *         price: 50.0
 *         available: 100
 *         total: 200
 *       - type: standard
 *         price: 20.0
 *         available: 300
 *         total: 500
 *     transportOptions:
 *      type: array
 *      description: <b>List of transport options</b> available for the concert
 *      items:
 *       type: object
 *       properties:
 *        lineName:
 *         type: string
 *         description: <b>Name</b> of the transport line
 *         example: "Bus Line 1"
 *        stops:
 *         type: array
 *         description: <b>List of objects stops</b> for the transport option
 *         items:
 *          type: object
 *          properties:
 *           city:
 *            type: string
 *            description: <b>City</b> of the stop
 *            example: "Ljubljana"
 *           departureTime:
 *            type: string
 *            format: date-time
 *            description: <b>Departure time</b> of the stop
 *            example: "2024-08-15T18:30:00Z"
 *           address:
 *            type: string
 *            description: <b>Address</b> of the stop
 *            example: "Main Street 123"
 *           order:
 *            type: number
 *            description: <b>Order</b> of the stop in the route 1, 2, 3, 4
 *            minimum: 1
 *            example: 1
 *          example:
 *           city: "Ljubljana"
 *           departureTime: "2024-08-15T18:30:00Z"
 *           address: "Main Street 123"
 *           order: 1
 *         example:
 *          - city: "Ljubljana"
 *            departureTime: "2024-08-15T18:30:00Z"
 *            address: "Main Street 123"
 *            order: 1
 *        price:
 *         type: number
 *         description: <b>Price</b> of the transport option
 *         minimum: 0
 *         example: 15.0
 *        available:
 *         type: number
 *         description: <b>Available seats</b> of the transport option
 *         minimum: 0
 *         example: 50
 *        total:
 *         type: number
 *         description: <b>Total seats</b> of the transport option
 *         minimum: 1
 *         example: 100
 *       example:
 *        lineName: "Bus Line 1"
 *        stops:
 *         - city: "Ljubljana"
 *           departureTime: "2024-08-15T18:30:00Z"
 *        price: 15.0
 *        available: 50
 *        total: 100
 *      example:
 *       lineName: "Bus Line 1"
 *       stops:
 *        - city: "Ljubljana"
 *          departureTime: "2024-08-15T18:30:00Z"
 *          address: "Main Street 123"
 *          order: 1
 *        - city: "Maribor"
 *          departureTime: "2024-08-15T19:30:00Z"
 *          address: "Central Station"
 *          order: 2
 *       price: 15.0
 *       available: 50
 *       total: 100
 *     status:
 *      type: string
 *      description: <b>Status</b> of the concert
 *      enum: ['active', 'cancelled', 'sold-out', 'past']
 *      example: "active"
 *     featured:
 *      type: boolean
 *      description: <b>Indicates if the concert is featured</b>
 *      example: false
 *     concertTicketsSold:
 *      type: number
 *      description: <b>Total number of tickets sold</b> for the concert
 *      minimum: 0
 *      example: 150
 *     viewCount:
 *      type: number
 *      description: <b>Number of views</b> of the concert
 *      minimum: 0
 *      example: 123
 *     favoritedBy:
 *      type: array
 *      description: <b>List of users who favorited the concert</b>
 *      items:
 *       description: <b>Reference to the user</b>
 *       type: mongoose.Schema.Types.ObjectId
 *       ref: 'User'
 *     createdBy:
 *      description: <b>Reference to the user who created the concert</b>
 *      type: mongoose.Schema.Types.ObjectId
 *      ref: 'User'
 *     createdAt:
 *      type: string
 *      format: date-time
 *      description: <b>Date and time when the concert was created</b>
 *      example: "2024-06-01T12:00:00Z"
 *     updatedAt:
 *      type: string
 *      format: date-time
 *      description: <b>Date and time when the concert was last updated</b>
 *      example: "2024-06-10T15:30:00Z"
 *    required:
 *    - _id
 *    - title
 *    - description
 *    - program
 *    - image
 *    - artists
 *    - date
 *    - venue
 *    - genre
 *    - ticketTypes
 *    - transportOptions
 *    - status
 *    - featured
 *    - viewCount
 *    - favoritedBy
 *    - createdBy
 *    - createdAt
 *    - updatedAt
 */

let APP_URL;
if (process.env.NODE_ENV === 'production') {
  APP_URL = process.env.PROD_APP_URL || 'https://koncerti.live';
}
// je docker ali development
else {
  APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000';
}

// shema koncerta, glej concert_list.html concert_card.html concert_detail.html
const concertSchema = new mongoose.Schema({
  title: {
    // naslov koncerta
    type: String,
    required: [true, 'Naslov koncerta je obvezen'],
    trim: true,
    minlength: [3, 'Naslov koncerta mora imeti vsaj 3 znake'],
    maxlength: [200, 'Naslov koncerta je predolg'],
  },
  description: {
    // opis koncerta
    type: String,
    required: [true, 'Opis koncerta je obvezen'],
    minlength: [10, 'Opis koncerta mora imeti vsaj 10 znakov'],
    maxlength: [5000, 'Opis koncerta je predolg'], // OPIS KONCERTA LLM
  },
  program: {
    // program koncerta
    type: String,
    required: [true, 'Program koncerta je obvezen'],
    maxlength: [10000, 'Program koncerta je predolg'], // PROGRAM KONCERTA LLM
  },
  // vkljuci vec slik,
  image: {
    // slika koncerta
    type: [String],
    default: [`${APP_URL}/uploads/concerts/default-concert.jpg`],
    required: [true, 'Slika koncerta je obvezna'],
  },
  // denormalizacija podvoji kar rabis od artista (opcijsko)
  artists: [
    // seznam izvajalcev na koncertu
    {
      type: mongoose.Schema.Types.ObjectId, // referenca na izvajalca (odvisna zbirka)
      ref: 'Artist',
      required: true,
    },
  ],
  date: {
    // datum koncerta
    type: Date,
    required: [true, 'Datum koncerta je obvezen'],
    validate: {
      // datum mora biti v prihodnosti
      validator: function (v) {
        if (this.isNew) {
          return v > new Date();
        }
        return true;
      },
      message: 'Datum koncerta mora biti v prihodnosti',
    },
  },
  venue: {
    // tocna lokacija koncerta
    name: {
      // ime prizorisca
      type: String,
      required: [true, 'Ime prizorisca je obvezno'],
    },
    address: {
      // naslov prizorisca
      type: String,
      required: [true, 'Naslov prizorisca je obvezen'],
    },
    city: {
      // mesto prizorisca
      type: String,
      required: [true, 'Mesto prizorisca je obvezno'],
    },
    country: {
      // drzava prizorisca
      type: String,
      required: [true, 'Država prizorisca je obvezna'],
    },
    coordinates: {
      // geografske koordinate prizorisca
      lat: {
        // sirina
        type: Number,
        required: [true, 'Geografska širina je obvezna'],
        min: -90,
        max: 90,
      },
      lng: {
        // dolzina
        type: Number,
        required: [true, 'Geografska dolžina je obvezna'],
        min: -180,
        max: 180,
      },
    },
  },
  // !!! lahko vec od enkrat zanrov
  genre: {
    // zanr koncerta, ce bomo rabli kasneje za LLMf, pazi ker je koncert ima lahko vec zanrov
    type: [String], // !!!!! TABELA ZANROV
    trim: true,
    lowercase: true,
    required: [true, 'Žanr je obvezen'],
  },
  // locela shema za hitrejsi dostop (opcijsko)
  ticketTypes: [
    // tabela objektov tipov vstopnic npr {type: "vip", price: 50, available: 100, total: 200}
    {
      type: {
        // tip vstopnice
        type: String,
        required: true,
        enum: ['standard', 'vip', 'standing', 'seated'],
      },
      price: {
        // cena vstopnice
        type: Number,
        required: true,
        min: [0, 'Cena ne more biti negativna'],
      },
      available: {
        // posodabljaj
        // razpolozljive vstopnice
        type: Number,
        required: true,
        min: [0, 'Razpoložljive vstopnice ne morejo biti negativne'],
      },
      total: {
        // skupno stevilo vstopnic
        type: Number,
        required: true,
        min: [1, 'Skupno število vstopnic mora biti vsaj 1'],
      },
    },
  ],
  transportOptions: [
    // tabela objektov moznih prevozov za isti koncert, 1 objekt predstavlja eno vozilo, torej en koncert ima lahko vec prevozov, tudi ce jih ne bomo uporabljali
    // npr. {lineName: "Avtobus 1", stops: [Ljubljana, Celje, Maribor], price: 10, available: 50, total: 100}
    {
      lineName: {
        // ime linije prevoza, npr. "Avtobus 1",
        type: String,
        required: true,
        trim: true,
        default: 'Avtobus',
      },
      stops: [
        // tabela objektov kjer se ustavi to vozilo, npr "Avtobus 1" ima stops
        // [{"Ljubljana", "18:00", "Glavna postaja"}, {"Celje", "19:00", "Avtobusna postaja"}, {"Maribor", "20:00", "Center"}]
        {
          city: {
            //  lahko dobis koordinate iz "nominatim" prek naslova
            type: String,
            required: true,
            trim: true,
          },
          departureTime: {
            type: Date, // format: "YYYY-MM-DDTHH:MM:SSZ" npr. "2025-11-16T11:47:27Z"
            required: true,
          },
          address: {
            type: String, // natančna lokacija postaje
            trim: true,
          },
          order: {
            type: Number, // vrstni red postaje na poti (1, 2, 3...)
            required: true,
            min: 1,
          },
        },
      ],
      price: {
        // cena prevoza, iz vseh krajev do koncerta enaka, lazja implementacija, ce treba bomo spremenili
        type: Number,
        required: true,
        min: [0, 'Cena ne more biti negativna'],
      },
      available: {
        // razpolozljiva mesta v vozilu
        type: Number,
        required: true,
        min: [0, 'Razpoložljiva mesta ne morejo biti negativna'],
      },
      total: {
        // skupno stevilo mest v vozilu
        type: Number,
        required: true,
        min: [1, 'Skupno število mest mora biti vsaj 1'],
      },
    },
  ],
  status: {
    // status koncerta (npr. ce je odpovedan, ze potekel itd.)
    type: String,
    enum: ['active', 'cancelled', 'sold-out', 'past'],
    default: 'active',
  },
  featured: {
    // ali je koncert izpostavljen na index.html
    type: Boolean,
    default: false,
  },
  concertTicketsSold: {
    // skupno stevilo prodanih vstopnic za ta koncert
    type: Number,
    default: 0,
    min: 0,
  },
  // sam to das vn za view count ko pridobivas koncert ob kliku
  viewCount: {
    // stevec ogledov koncerta povezava gor na featured bolj ko ogledan bolj izpostavljen
    type: Number,
    default: 0,
    min: 0,
  },
  favoritedBy: [
    // tabela referenc uporabnikov ki so koncert dodali med priljubljene
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  createdBy: {
    // referenca na uporabnika ki je ustvaril koncert (nek admin)
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    // datum kdaj je bil dodan koncert
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    // datum zadnje posodobitve koncerta
    type: Date,
    default: Date.now,
  },
});

// indexi za iskanje in filtriranje
concertSchema.index({ title: 'text', description: 'text' });
concertSchema.index({ date: 1 });
concertSchema.index({ 'venue.country': 1 });
concertSchema.index({ status: 1 });

// posodobi datum zadnje posodobitve
concertSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// STATIC METHOD: get paginated concerts
concertSchema.statics.getPaginated = async function ({ offset, limit, search, status }) {
  const query = {};

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { 'venue.city': { $regex: search, $options: 'i' } },
    ];
  }

  if (status) {
    query.status = status;
  }

  const [concerts, totalCount] = await Promise.all([
    this.find(query)
      .populate('artists', 'name image')
      .populate('createdBy', 'username email')
      .sort({ date: -1 })
      .skip(offset)
      .limit(limit)
      .lean(),
    this.countDocuments(query),
  ]);

  return { concerts, totalCount };
};

export default mongoose.model('Concert', concertSchema, 'concerts'); // ime modela je Concert ime zbirke (collection v mongo bazi) pa concerts
