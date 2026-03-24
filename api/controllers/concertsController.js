import mongoose from 'mongoose';
import analyticsService from '../services/analytics.js';

const Concert = mongoose.model('Concert');
const Artist = mongoose.model('Artist');
const Message = mongoose.model('Message');

/**
 * @openapi
 * /concerts:
 *  post:
 *   summary: Create a new concert
 *   description: Create a new concert (admin only). Image is uploaded as multipart/form-data.
 *   tags: [Concerts]
 *   security:
 *    - jwt: []
 *   requestBody:
 *    required: true
 *    content:
 *     multipart/form-data:
 *      schema:
 *       type: object
 *       required:
 *        - title
 *        - description
 *        - program
 *        - date
 *        - venue
 *        - ticketTypes
 *        - createdBy
 *       properties:
 *        title:
 *         type: string
 *         example: "Rock Festival 2025"
 *        description:
 *         type: string
 *         example: "An amazing rock festival featuring top bands"
 *        program:
 *         type: string
 *         example: "Opening at 7 PM, Main show at 8 PM"
 *        image:
 *         type: string
 *         format: binary
 *         description: Concert poster image (max 5MB)
 *        artists:
 *         type: string
 *         description: JSON array of artist IDs
 *         example: '["507f1f77bcf86cd799439011"]'
 *        date:
 *         type: string
 *         format: date-time
 *         example: "2025-08-15T20:00:00Z"
 *        venue:
 *         type: string
 *         description: JSON object with venue details
 *         example: '{"name":"Arena Ljubljana","address":"Dunajska cesta 200","city":"Ljubljana","country":"Slovenia","coordinates":{"lat":46.0569,"lng":14.5058}}'
 *        genre:
 *         type: string
 *         description: JSON array of genres
 *         example: '["rock","metal"]'
 *        ticketTypes:
 *         type: string
 *         description: JSON array of ticket types
 *         example: '[{"type":"vip","price":50,"available":100,"total":200}]'
 *        transportOptions:
 *         type: string
 *         description: JSON array of transport options
 *         example: '[{"lineName":"Bus Line 1","stops":[],"price":15,"available":50,"total":100}]'
 *        featured:
 *         type: string
 *         enum: ['true', 'false']
 *         example: "false"
 *        createdBy:
 *         type: string
 *         description: User ID of the creator
 *         example: "507f1f77bcf86cd799439011"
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
 *          example: "Koncert je bil uspešno ustvarjen"
 *         concert:
 *          $ref: '#/components/schemas/Concert'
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
 *          example: "Vsa obvezna polja morajo biti izpolnjena"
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
 *          example: "Napaka pri ustvarjanju koncerta"
 */
export const createConcert = async (req, res) => {
  try {
    let parsedBody = { ...req.body };
    if (typeof req.body.artists === 'string') {
      parsedBody.artists = JSON.parse(req.body.artists);
    }
    if (typeof req.body.venue === 'string') {
      parsedBody.venue = JSON.parse(req.body.venue);
    }
    if (typeof req.body.genre === 'string') {
      parsedBody.genre = JSON.parse(req.body.genre);
    }
    if (typeof req.body.ticketTypes === 'string') {
      parsedBody.ticketTypes = JSON.parse(req.body.ticketTypes);
    }
    if (typeof req.body.transportOptions === 'string') {
      parsedBody.transportOptions = JSON.parse(req.body.transportOptions);
    }
    if (typeof req.body.featured === 'string') {
      parsedBody.featured = req.body.featured === 'true';
    }

    const {
      title,
      description,
      program,
      artists,
      date,
      venue,
      genre,
      ticketTypes,
      transportOptions,
      featured,
      createdBy,
    } = parsedBody;

    // Handle uploaded image
    const imageUrl = req.uploadedImageUrl || 'https://koncerti.live/uploads/concerts/default-concert.jpg';

    // Validacija obveznih polj
    if (!title || !description || !program || !date || !venue || !createdBy) {
      return res.status(400).json({
        success: false,
        message: 'Vsa obvezna polja morajo biti izpolnjena',
      });
    }

    // Preveri ali so artists IDji veljavni
    if (artists && artists.length > 0) {
      const validArtists = await Artist.find({ _id: { $in: artists } });
      if (validArtists.length !== artists.length) {
        return res.status(400).json({
          success: false,
          message: 'Eden ali več izvajalcev ne obstaja',
        });
      }
    }

    // Validacija datuma - mora biti v prihodnosti
    const concertDate = new Date(date);
    if (concertDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Datum koncerta mora biti v prihodnosti',
      });
    }

    // Validacija venue koordinat
    if (
      !venue.coordinates ||
      venue.coordinates.lat < -90 ||
      venue.coordinates.lat > 90 ||
      venue.coordinates.lng < -180 ||
      venue.coordinates.lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Koordinate prizorisca niso pravilne',
      });
    }

    // Validacija ticket types
    if (!ticketTypes || ticketTypes.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Koncert mora imeti vsaj en tip vstopnic',
      });
    }

    // Preveri da je available <= total za vsak ticket type
    for (const ticket of ticketTypes) {
      if (ticket.available > ticket.total) {
        return res.status(400).json({
          success: false,
          message: 'Razpoložljive vstopnice ne smejo presegati skupnega števila',
        });
      }
    }

    // Validacija transport options (če obstajajo)
    if (transportOptions && transportOptions.length > 0) {
      for (const transport of transportOptions) {
        if (transport.available > transport.total) {
          return res.status(400).json({
            success: false,
            message: 'Razpoložljiva mesta v prevozu ne smejo presegati skupnega števila',
          });
        }
        // Preveri da so stops pravilno urejeni
        if (transport.stops && transport.stops.length > 0) {
          const orders = transport.stops.map((s) => s.order).sort((a, b) => a - b);
          for (let i = 0; i < orders.length; i++) {
            if (orders[i] !== i + 1) {
              return res.status(400).json({
                success: false,
                message: 'Vrstni red postaj mora biti pravilno oštevilčen (1, 2, 3...)',
              });
            }
          }
        }
      }
    }

    // Ustvari novi koncert
    const newConcert = new Concert({
      title: title.trim(),
      description: description.trim(),
      program: program.trim(),
      image: [imageUrl],
      artists: artists || [],
      date: concertDate,
      venue: {
        name: venue.name.trim(),
        address: venue.address.trim(),
        city: venue.city.trim(),
        country: venue.country.trim(),
        coordinates: {
          lat: venue.coordinates.lat,
          lng: venue.coordinates.lng,
        },
      },
      genre: Array.isArray(genre) ? genre.map((g) => g.toLowerCase().trim()) : [],
      ticketTypes: ticketTypes,
      transportOptions: transportOptions || [],
      status: 'active',
      featured: featured || false,
      concertTicketsSold: 0,
      viewCount: 0,
      createdBy: createdBy,
    });

    await newConcert.save();

    await newConcert.populate('artists', 'name image genre');
    await newConcert.populate('createdBy', 'username firstName lastName');

    // Uvodno sporočilo v pogovoru koncerta
    try {
      await Message.create({
        concert: newConcert._id,
        user: req.user._id, // Admin ki je ustvaril koncert
        message: `Dobrodošli v pogovor o koncertu "${newConcert.title}"!`,
      });
      console.log(`Welcome message created for concert ${newConcert._id}`);
    } catch (msgError) {
      console.error('Error creating welcome message:', msgError);
      // Ne prekinjamo celotnega requesta, če sporočilo ne uspe
    }

    // Update analytics - increment total concerts
    await analyticsService.incrementField('totalConcerts', 1);

    return res.status(201).json({
      success: true,
      message: 'Koncert je bil uspešno ustvarjen',
      concert: newConcert,
    });
  } catch (error) {
    console.error('Error creating concert:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: 'Napaka pri validaciji podatkov',
        errors: messages,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Napaka pri ustvarjanju koncerta',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /concerts:
 *  get:
 *   summary: Get all concerts
 *   description: Retrieve a paginated list of concerts with optional filters and search
 *   tags: [Concerts]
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
 *       default: 10
 *       minimum: 1
 *       maximum: 100
 *      description: Number of items per page
 *      example: 10
 *    - in: query
 *      name: status
 *      schema:
 *       type: string
 *       enum: [active, cancelled, sold-out, past]
 *      description: Filter by concert status
 *      example: active
 *    - in: query
 *      name: genre
 *      schema:
 *       type: string
 *      description: Filter by genre (case-insensitive)
 *      example: rock
 *    - in: query
 *      name: city
 *      schema:
 *       type: string
 *      description: Filter by city (case-insensitive partial match)
 *      example: Ljubljana
 *    - in: query
 *      name: featured
 *      schema:
 *       type: boolean
 *      description: Filter featured concerts only
 *      example: true
 *    - in: query
 *      name: search
 *      schema:
 *       type: string
 *      description: Search in title, description, program, genre, venue name, city, or address
 *      example: festival
 *    - in: query
 *      name: sortBy
 *      schema:
 *       type: string
 *       default: date
 *      description: Field to sort by
 *      example: date
 *    - in: query
 *      name: order
 *      schema:
 *       type: string
 *       enum: [asc, desc]
 *       default: asc
 *      description: Sort order (ascending or descending)
 *      example: asc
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
 *         concerts:
 *          type: array
 *          items:
 *           $ref: '#/components/schemas/Concert'
 *         pagination:
 *          type: object
 *          properties:
 *           total:
 *            type: integer
 *            description: Total number of concerts matching the filters
 *            example: 50
 *           page:
 *            type: integer
 *            description: Current page number
 *            example: 1
 *           pages:
 *            type: integer
 *            description: Total number of pages
 *            example: 5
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
 *          example: "Napaka pri pridobivanju koncertov"
 */
export const getAllConcerts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      genre,
      city,
      featured,
      search,
      sortBy = 'date',
      order = 'asc',
    } = req.query;

    const query = {};

    // Filters
    if (status) query.status = status;
    if (genre) query.genre = { $in: [genre.toLowerCase()] };
    if (city) query['venue.city'] = new RegExp(city, 'i');
    if (featured !== undefined) query.featured = featured === 'true';
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { program: searchRegex },
        { genre: searchRegex },
        { 'venue.name': searchRegex },
        { 'venue.city': searchRegex },
        { 'venue.address': searchRegex },
      ];
    }

    const sort = {};
    sort[sortBy] = order === 'desc' ? -1 : 1;

    const concerts = await Concert.find(query)
      .populate('artists', 'name image genre')
      .populate('createdBy', 'username firstName lastName')
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Concert.countDocuments(query);

    return res.status(200).json({
      success: true,
      concerts,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching concerts:', error);
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju koncertov',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /concerts/{id}:
 *  get:
 *   summary: Get a concert by ID
 *   description: Retrieve details of a specific concert. View count is automatically incremented.
 *   tags: [Concerts]
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Concert ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
 *   responses:
 *    '200':
 *     description: Concert details retrieved successfully
 *     content:
 *      application/json:
 *       schema:
 *        type: object
 *        properties:
 *         success:
 *          type: boolean
 *          example: true
 *         concert:
 *          $ref: '#/components/schemas/Concert'
 *    '400':
 *     description: Invalid concert ID format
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
 *          example: "Neveljaven ID koncerta"
 *    '404':
 *     description: Concert not found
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
 *          example: "Koncert ni bil najden"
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
 *          example: "Napaka pri pridobivanju koncerta"
 */
export const getConcertById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID koncerta',
      });
    }

    const concert = await Concert.findById(id)
      .populate('artists', 'name image genre spotifyId followerCount')
      .populate('createdBy', 'username firstName lastName')
      .populate('favoritedBy', 'username');

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni bil najden',
      });
    }

    // Increment view count
    concert.viewCount += 1;
    await concert.save();

    return res.status(200).json({
      success: true,
      concert,
    });
  } catch (error) {
    console.error('Error fetching concert:', error);
    return res.status(500).json({
      success: false,
      message: 'Napaka pri pridobivanju koncerta',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /concerts/{id}:
 *  put:
 *   summary: Update a concert
 *   description: Update concert details. Only admin users can update concerts.
 *   tags: [Concerts]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Concert ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
 *   requestBody:
 *    required: true
 *    content:
 *     application/json:
 *      schema:
 *       type: object
 *       properties:
 *        title:
 *         type: string
 *         example: "Updated Rock Festival 2025"
 *        description:
 *         type: string
 *         example: "Updated description for the festival"
 *        program:
 *         type: string
 *         example: "Updated program details"
 *        status:
 *         type: string
 *         enum: [active, cancelled, sold-out, past]
 *         example: "active"
 *        featured:
 *         type: boolean
 *         example: true
 *        genre:
 *         type: array
 *         items:
 *          type: string
 *         example: ["rock", "pop"]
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
 *          example: "Koncert je bil uspešno posodobljen"
 *         concert:
 *          $ref: '#/components/schemas/Concert'
 *    '400':
 *     description: Invalid concert ID or validation error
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
 *          example: "Neveljaven ID koncerta"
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
 *    '404':
 *     description: Concert not found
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
 *          example: "Koncert ni bil najden"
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
 *          example: "Napaka pri posodabljanju koncerta"
 */
export const updateConcert = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID koncerta',
      });
    }

    const concert = await Concert.findById(id);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni bil najden',
      });
    }

    // Update fields
    const allowedUpdates = [
      'title',
      'description',
      'program',
      'image',
      'artists',
      'date',
      'venue',
      'genre',
      'ticketTypes',
      'transportOptions',
      'status',
      'featured',
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        concert[field] = req.body[field];
      }
    });

    concert.updatedAt = Date.now();

    await concert.save();
    await concert.populate('artists', 'name image genre');
    await concert.populate('createdBy', 'username firstName lastName');

    return res.status(200).json({
      success: true,
      message: 'Koncert je bil uspešno posodobljen',
      concert,
    });
  } catch (error) {
    console.error('Error updating concert:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: 'Napaka pri validaciji podatkov',
        errors: messages,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Napaka pri posodabljanju koncerta',
      error: error.message,
    });
  }
};

/**
 * @openapi
 * /concerts/{id}:
 *  delete:
 *   summary: Delete a concert
 *   description: Delete a concert by ID. Only admin users can delete concerts. Analytics are updated automatically.
 *   tags: [Concerts]
 *   security:
 *    - jwt: []
 *   parameters:
 *    - in: path
 *      name: id
 *      required: true
 *      schema:
 *       type: string
 *       pattern: '^[a-fA-F\d]{24}$'
 *      description: Concert ID (MongoDB ObjectId)
 *      example: "507f1f77bcf86cd799439011"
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
 *          example: "Koncert je bil uspešno izbrisan"
 *    '400':
 *     description: Invalid concert ID format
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
 *          example: "Neveljaven ID koncerta"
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
 *    '404':
 *     description: Concert not found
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
 *          example: "Koncert ni bil najden"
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
 *          example: "Napaka pri brisanju koncerta"
 */
export const deleteConcert = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Neveljaven ID koncerta',
      });
    }

    const concert = await Concert.findById(id);

    if (!concert) {
      return res.status(404).json({
        success: false,
        message: 'Koncert ni bil najden',
      });
    }

    await Concert.findByIdAndDelete(id);

    // Update analytics - decrement total concerts
    await analyticsService.incrementField('totalConcerts', -1);

    return res.status(200).json({
      success: true,
      message: 'Koncert je bil uspešno izbrisan',
    });
  } catch (error) {
    console.error('Error deleting concert:', error);
    return res.status(500).json({
      success: false,
      message: 'Napaka pri brisanju koncerta',
      error: error.message,
    });
  }
};
