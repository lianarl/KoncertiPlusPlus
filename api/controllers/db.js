import mongoose from 'mongoose';
import User from '../models/users.js';
import Artist from '../models/artists.js';
import Concert from '../models/concerts.js';
import Ticket from '../models/tickets.js';
import Message from '../models/messages.js';
import Contact from '../models/contacts.js';
import Analytics from '../models/analytics.js';
import bcrypt from 'bcryptjs';

import {
  generateUsers,
  generateArtists,
  generateConcerts,
  generateTickets,
  generateMessages,
  generateContacts,
  generateAnalytics,
  assignFollowers,
} from '../../data/generators.js';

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
 * /db/import:
 *  post:
 *   summary: Import seed data
 *   description: Delete all existing data and import fresh seed data for testing. Admin only.
 *   tags: [Database]
 *   security:
 *    - jwt: []
 *   responses:
 *    '200':
 *     description: Data imported successfully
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
 *          example: "Seed podatki uspešno uvoženi!"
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
const importData = async (req, res) => {
  try {
    console.log('🔥 Importing seed data...');

    // CLEAN EXISTING DATA FIRST (documents + indexes)
    const collections = mongoose.connection.collections;

    for (const name in collections) {
      try {
        await collections[name].deleteMany();

        // Drop indexes (keeps _id only)
        await collections[name].dropIndexes();
      } catch (e) {
        if (!e.message.includes('ns not found')) {
          console.log(`Index drop error in ${name}:`, e.message);
        }
      }
    }

    // 1. USTVARI ADMIN UPORABNIKA NAJPREJ
    console.log('👤 Creating admin user...');
    const adminUser = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      username: 'admin_1',
      email: 'admin@koncerti.net',
      password: 'password123', // Že hashirano ko das v bazo
      role: 'admin',
      status: 'active',
      profileImage: `${APP_URL}/uploads/users/default-avatar.png`,
      loyaltyPoints: 100,
      accountSecurity: {
        emailVerified: true,
      },
      notifications: { concerts: true, artists: true, promotions: true },
    });
    console.log('✅ Admin user created:', adminUser._id);

    // 2. GENERATE BASE DATA
    const users = await User.insertMany(generateUsers(30));
    console.log('Users imported');
    const artists = await Artist.insertMany(generateArtists(30, adminUser._id));
    console.log('Artists imported');

    // 2.5. ASSIGN FOLLOWERS (napolni followers in followedArtists)
    const followerUpdates = assignFollowers(users, artists);

    // Posodobi userje z followedArtists
    for (const update of followerUpdates.users) {
      await User.findByIdAndUpdate(update.userId, {
        followedArtists: update.followedArtists,
      });
    }

    // Posodobi artiste z followers in followerCount
    for (const update of followerUpdates.artists) {
      await Artist.findByIdAndUpdate(update.artistId, {
        followers: update.followers,
        followerCount: update.followers.length,
      });
    }
    console.log('Followers assigned');

    // 3. GENERATE CONCERTS Z ADMIN UPORABNIKOM
    const concerts = await Concert.insertMany(generateConcerts(artists, 30, adminUser._id));
    console.log('Concerts imported');

    const tickets = await Ticket.insertMany(generateTickets(users, concerts, 40));
    console.log('Tickets imported');
    const messages = await Message.insertMany(generateMessages(users, concerts, 120));
    console.log('Messages imported');
    const contacts = await Contact.insertMany(generateContacts(12));
    console.log('Contacts imported');
    const analytics = await Analytics.insertMany(generateAnalytics(concerts, artists));
    console.log('Analytics imported');
    console.log('✅ Seed data imported successfully');

    res.status(201).json({
      success: true,
      message: 'Seed data imported.',
      counts: {
        admin: 1,
        users: users.length,
        artists: artists.length,
        concerts: concerts.length,
        tickets: tickets.length,
        messages: messages.length,
        contacts: contacts.length,
        analytics: analytics.length,
      },
    });
  } catch (err) {
    console.error('❌ Seed import error:', err);
    res.status(500).json({
      success: false,
      message: 'Seed import failed',
      error: err.message,
    });
  }
};

const resetDatabase = async (req, res) => {
  try {
    console.log('⚠️ Destroying all DB data...');

    // CLEAN EXISTING DATA FIRST (documents + indexes)
    const collections = mongoose.connection.collections;

    for (const name in collections) {
      try {
        await collections[name].deleteMany();

        // Drop indexes (keeps _id only)
        await collections[name].dropIndexes();
      } catch (e) {
        if (!e.message.includes('ns not found')) {
          console.log(`Index drop error in ${name}:`, e.message);
        }
      }
    }

    console.log('✅ All data deleted');
    res.status(200).json({ success: true, message: 'All data wiped.' });
  } catch (err) {
    console.error('❌ Destroy error:', err);
    res.status(500).json({ success: false, message: 'Destroy failed', error: err.message });
  }
};

export default {
  importData,
  resetDatabase,
};

// !!!!!!!! HARDCODED BASA INPUT !!!!!!!!!!

/*import mongoose from 'mongoose';

// Izbriši vse podatke
const resetDatabase = async (req, res) => {
  try {
    const collections = mongoose.connection.collections;

    // Izbriši vse zbirke
    for (const key in collections) {
      await collections[key].deleteMany({});
    }

    res.json({
      success: true,
      message: 'Vsi podatki so bili uspešno izbrisani iz podatkovne baze.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Napaka pri brisanju podatkov: ' + error.message,
    });
  }
};

// Prvo pobrise vse kar je v bazi nato pa uvozi na novo podatke
const importData = async (req, res) => {
  try {
    const collections = mongoose.connection.collections;

    // Izbriši vse zbirke
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Napaka pri brisanju podatkov: ' + error.message,
    });
  }

  try {
    // Uvozi modele
    const User = mongoose.model('User');
    const Artist = mongoose.model('Artist');
    const Concert = mongoose.model('Concert');
    const Ticket = mongoose.model('Ticket');
    const Contact = mongoose.model('Contact');
    const Message = mongoose.model('Message');

    /* --------------------------------------------------
     * 0) USTVARI TESTNI KONTAKTNI OBRAZEC
     * ------------------------------------------------ 

    await Contact.insertOne({
      name: 'Test User',
      email: 'testuser@example.com',
      subject: 'Test Subject',
      message: 'This is a test message.',
    });

    /* --------------------------------------------------
     * 1) USTVARI TESTNE UPORABNIKE
     * ------------------------------------------------ 
    const users = await User.insertMany([
      {
        firstName: 'Admin',
        lastName: 'User',
        username: 'admin',
        email: 'admin@koncerti.net',
        password: 'admin12345', // bo se HASHAL zaradi pre('save')
        role: 'admin',
        status: 'active',
        emailVerified: true,
        profileImage: '/img/default-avatar.png',
        loyaltyPoints: 0,
        notifications: { concerts: true, artists: true, promotions: true },
      },
      {
        firstName: 'Janez',
        lastName: 'Novak',
        username: 'janez',
        email: 'janez@example.com',
        password: 'janez12345',
        role: 'user',
        status: 'active',
        emailVerified: true,
        loyaltyPoints: 120,
      },
    ]);
    /* --------------------------------------------------
     * 2) USTVARI IZVAJALCE
     * ------------------------------------------------ 
    const artists = await Artist.insertMany([
      {
        name: 'Louis Tomlinson',
        genre: ['pop', 'pop rock'],
        image: '/uploads/artists/louis-tomlinson.jpg',
      },
      {
        name: 'Beth Hart',
        genre: ['blues rock'],
        image: '/uploads/artists/beth-hart.jpg',
      },
      {
        name: 'I Prevail',
        genre: ['metalcore'],
        image: '/uploads/artists/i-prevail.jpg',
      },
    ]);

    /* --------------------------------------------------
     * 3) USTVARI KONCERTE
     * (Skladno s tvojo Concert shemo)
     * ------------------------------------------------ 
    const concerts = await Concert.insertMany([
      {
        title: 'Louis Tomlinson - World Tour 2026',
        artist: artists[0]._id,
        venue: {
          name: 'Stadthalle Graz',
          address: 'Messeplatz 1',
          city: 'Graz',
          country: 'Austria',
          coordinates: {
            lat: 47.0707,
            lng: 15.4395,
          },
        },
        date: new Date('2026-10-10T20:00:00'),
        capacity: 5000,
        description: 'Louis Tomlinson se vrača z novo svetovno turnejo!',
        program: 'Odhod iz Ljubljane ob 14:00, koncert ob 20:00.',
        image: '/uploads/concerts/louis-tomlinson.jpg',
        availableTickets: 3500,
        transportOptions: [
          {
            lineName: 'Avtobus 1',
            stops: [
              {
                city: 'Ljubljana',
                departureTime: new Date('2026-10-10T20:00:00'),
                address: 'Glavna postaja',
                order: 1,
              },
              {
                city: 'Celje',
                departureTime: new Date('2026-10-10T20:00:00'),
                address: 'Avtobusna postaja',
                order: 2,
              },
            ],
            price: 40,
            total: 100,
            available: 100,
          },
        ],
        createdBy: users[0]._id,
      },
      {
        title: 'Beth Hart - European Tour',
        artist: artists[1]._id,
        venue: {
          name: 'Stadthalle Graz',
          address: 'Messeplatz 1',
          city: 'Graz',
          country: 'Austria',
          coordinates: {
            lat: 47.0707,
            lng: 15.4395,
          },
        },
        date: new Date('2026-05-05T21:00:00'),
        capacity: 3000,
        description: 'Legendarna blues rock pevka Beth Hart!',
        program: 'Odhod iz Ljubljane ob 16:00, koncert ob 21:00.',
        image: '/uploads/concerts/beth-hart.jpg',
        availableTickets: 2500,
        transportOptions: [
          {
            lineName: 'Avtobus A',
            stops: [
              {
                city: 'Ljubljana',
                departureTime: new Date('2026-10-10T20:00:00'),
                address: 'AP Ljubljana',
                order: 1,
              },
              {
                city: 'Postojna',
                departureTime: new Date('2026-10-10T20:00:00'),
                address: 'AP Postojna',
                order: 2,
              },
            ],
            price: 35,
            total: 90,
            available: 90,
          },
        ],
        createdBy: users[0]._id,
      },
    ]);

    await Message.insertOne({
      concert: concerts[0]._id,
      user: users[1]._id,
      message: 'Testno sporočilo v klepetu o koncertu.',
      timestamp: new Date(),
    });

    /* --------------------------------------------------
     * 4) USTVARI TESTNE TICKETE
     * (z ustrezno strukturo za Ticket shemo)
     * ------------------------------------------------ 
    await Ticket.insertMany([
      {
        concert: concerts[0]._id,
        user: users[1]._id,
        quantity: 2,

        ticketIncluded: true,
        ticketDetails: {
          ticketType: 'standing',
          ticketPrice: 60,
        },

        transportIncluded: true,
        transportDetails: {
          lineName: 'Avtobus 1',
          boardingStop: {
            city: 'Ljubljana',
            departureTime: '14:00',
            address: 'Glavna postaja',
          },
          transportPrice: 30,
        },

        loyaltyPointsUsed: 10,
        loyaltyPointsEarned: 5,

        totalPrice: (60 + 30) * 2 - 10, // pravilna formula

        paymentMethod: 'credit-card',
        paymentStatus: 'completed',
      },
    ]);

    /* --------------------------------------------------
     * RESPONSE
     * ------------------------------------------------ 
    res.json({
      success: true,
      message: `Začetni podatki uspešno uvoženi! (${users.length} uporabnikov, ${artists.length} izvajalcev, ${concerts.length} koncertov)`,
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      success: false,
      message: 'Napaka pri uvozu podatkov: ' + error.message,
    });
  }
};

export default {
  resetDatabase,
  importData,
};*/
