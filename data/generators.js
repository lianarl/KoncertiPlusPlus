import { randomInt, pick, pickMany, randomDate, randomImage } from '../api/utils/random.js';
import bcrypt, { hash } from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

// Usernames & artist names
const sampleFirst = ['Ana', 'Marko', 'Eva', 'Tim', 'Sara', 'Nika', 'Jan', 'Luka', 'Tina'];
const sampleLast = ['Novak', 'Kovač', 'Zupan', 'Potočnik', 'Horvat', 'Zajc', 'Kralj'];
const sampleGenres = ['Rock', 'Pop', 'Electronic', 'Hip-Hop', 'Metal', 'Jazz'];
const sampleCities = ['Ljubljana', 'Maribor', 'Celje', 'Kranj', 'Koper', 'Novo Mesto'];
const sampleVenues = [
  { name: 'Arena Stožice', city: 'Ljubljana', address: 'Vojkova cesta 100' },
  { name: 'Hala Tivoli', city: 'Ljubljana', address: 'Celovška cesta 25' },
  { name: 'Dvorana Tabor', city: 'Maribor', address: 'Mladinska ulica 24' },
  { name: 'Celjski dom', city: 'Celje', address: 'Krekov trg 3' },
  { name: 'Stara elektrarna', city: 'Kranj', address: 'Cesta Staneta Žagarja 37' },
];

let APP_URL;
if (process.env.NODE_ENV === 'production') {
  APP_URL = process.env.PROD_APP_URL || 'https://koncerti.live';
}
// je docker ali development
else {
  APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000';
}

// Helper za generiranje random slik
const randomUserImage = (index) => {
  // Opcija 1: Online placeholder
  // return `https://i.pravatar.cc/300?img=${(index % 70) + 1}`;

  // Opcija 2: Lokalna slika (polni URL)
  return `${APP_URL}/uploads/users/default-avatar.png`;
};

const randomArtistImage = (index) => {
  // Opcija 1: Online placeholder
  // return `https://source.unsplash.com/300x300/?musician,artist&sig=${index}`;

  // Opcija 2: Lokalna slika (polni URL)
  return `${APP_URL}/uploads/artists/default-artist.png`;
};

const randomConcertImage = (index) => {
  // Opcija 1: Online placeholder
  // return `https://source.unsplash.com/800x600/?concert,music,festival&sig=${index}`;

  // Opcija 2: Lokalna slika (polni URL)
  return `${APP_URL}/uploads/concerts/default-concert.jpg`;
};

export const generateUsers = (count = 20) => {
  return Array.from({ length: count }).map((_, i) => ({
    email: `user${i}@mail.com`,
    username: `user${i}`,
    password: bcrypt.hashSync('password123', 12),
    firstName: pick(sampleFirst),
    lastName: pick(sampleLast),
    role: 'user',
    status: pick(['active']),
    loyaltyPoints: randomInt(0, 500),
    profileImage: randomUserImage(i),
    accountSecurity: {
      emailVerified: true,
    },
    notifications: {
      concerts: Math.random() > 0.3,
      artists: Math.random() > 0.3,
      promotions: Math.random() > 0.5,
    },
  }));
};

export const generateArtists = (count = 60, createdByUserId) => {
  return Array.from({ length: count }).map((_, i) => ({
    name: `${pick(sampleFirst)} ${pick(sampleLast)}`,
    genre: pickMany(sampleGenres, 2),
    image: randomArtistImage(i),
    featured: Math.random() > 0.7,
    createdBy: createdByUserId,
  }));
};

// Dodaj createdByUserId parameter
export function generateConcerts(artists, count, createdByUserId) {
  const concerts = [];

  for (let i = 0; i < count; i++) {
    const artist = pick(artists);
    const venue = pick(sampleVenues);
    const concertDate = new Date(Date.now() + Math.random() * 90 * 24 * 60 * 60 * 1000); // Naslednji 90 dni

    // Generiraj ticketTypes
    const ticketTypes = [
      {
        type: 'standard',
        price: randomInt(30, 50),
        total: randomInt(200, 500),
        available: randomInt(100, 500),
      },
      {
        type: 'vip',
        price: randomInt(80, 150),
        total: randomInt(50, 100),
        available: randomInt(20, 100),
      },
    ];

    // Včasih dodaj še standing/seated
    if (Math.random() > 0.5) {
      ticketTypes.push({
        type: 'standing',
        price: randomInt(25, 40),
        total: randomInt(300, 600),
        available: randomInt(150, 600),
      });
    }

    if (Math.random() > 0.6) {
      ticketTypes.push({
        type: 'seated',
        price: randomInt(40, 70),
        total: randomInt(150, 300),
        available: randomInt(80, 300),
      });
    }

    // Generiraj transportOptions (50% verjetnost)
    const transportOptions = [];
    if (Math.random() > 0.5) {
      const numLines = randomInt(1, 3);
      for (let j = 0; j < numLines; j++) {
        const stops = [];
        const numStops = randomInt(2, 4);

        for (let k = 0; k < numStops; k++) {
          const stopCity = pick(sampleCities);
          const departureTime = new Date(concertDate.getTime() - (numStops - k) * 60 * 60 * 1000); // 1 ura pred koncertom za vsako postajo

          stops.push({
            city: stopCity,
            departureTime: departureTime,
            address: `${pick(['Avtobusna postaja', 'Glavna postaja', 'Center'])} ${stopCity}`,
            order: k + 1,
          });
        }

        transportOptions.push({
          lineName: `Avtobus ${j + 1}`,
          stops: stops,
          price: randomInt(15, 40),
          total: randomInt(40, 60),
          available: randomInt(20, 60),
        });
      }
    }

    // Določi status
    let status = 'active';
    if (Math.random() > 0.95) status = 'cancelled';
    else if (Math.random() > 0.9) status = 'sold-out';
    else if (concertDate < new Date()) status = 'past';

    concerts.push({
      title: `${artist.name} Live ${i + 1}`,
      artists: [artist._id],

      venue: {
        name: venue.name,
        address: venue.address,
        city: venue.city,
        country: 'Slovenia',
        coordinates: {
          lat: 46.056946 + (Math.random() - 0.5) * 0.5, // Random okoli Ljubljane
          lng: 14.505751 + (Math.random() - 0.5) * 0.5,
        },
      },

      date: concertDate,

      ticketTypes: ticketTypes,
      transportOptions: transportOptions,

      genre: pickMany(sampleGenres, randomInt(1, 2)),

      description: `Opis avtomatsko generiranega koncerta ${i + 1}. Pridružite se nam na nepozabnem večeru z ${artist.name}! Lorem ipsum dolor sit amet, consectetur adipiscing elit.`,

      program: `18:00 - Odprtje vrat\n19:00 - Predskupina\n20:30 - ${artist.name}\n22:30 - Zaključek`,

      image: [randomConcertImage(i)],

      status: status,
      featured: Math.random() > 0.85,
      concertTicketsSold: randomInt(0, 200),
      viewCount: randomInt(50, 5000),

      favoritedBy: [], // Prazna tabela (lahko se polni kasneje)

      createdBy: createdByUserId,
    });
  }

  return concerts;
}

export const generateTickets = (users, concerts, count = 30) => {
  return Array.from({ length: count }).map(() => {
    const concert = pick(concerts);
    const ticketType = pick(concert.ticketTypes);
    const quantity = randomInt(1, 4);

    const ticketIncluded = Math.random() > 0.05; // 95% ima vstopnico
    const transportIncluded = concert.transportOptions.length > 0 && Math.random() > 0.2;

    let ticketPrice = ticketIncluded ? ticketType.price * quantity : 0;
    let transportPrice = 0;
    let transportDetails = undefined;

    if (transportIncluded && concert.transportOptions.length > 0) {
      const transport = pick(concert.transportOptions);
      transportPrice = transport.price * quantity;

      transportDetails = {
        lineName: transport.lineName,
        boardingStop: pick(transport.stops),
        transportPrice: transport.price,
      };
    }

    const loyaltyPointsUsed = randomInt(0, 20);
    const totalPrice = ticketPrice + transportPrice;
    const loyaltyPointsEarned = Math.floor(totalPrice * 0.1); // 10% loyalty points

    return {
      user: users[0]._id, // Spremeni v pick(users)
      concert: concert._id,
      quantity: quantity,

      ticketIncluded: ticketIncluded,
      ticketDetails: ticketIncluded
        ? {
            ticketType: ticketType.type,
            ticketPrice: ticketType.price,
          }
        : undefined,

      transportIncluded: transportIncluded,
      transportDetails: transportDetails,

      totalPrice: totalPrice,
      loyaltyPointsUsed: loyaltyPointsUsed,
      loyaltyPointsEarned: loyaltyPointsEarned,

      paymentDetails: {
        paymentMethod: pick(['credit-card', 'blockchain']),
        paymentStatus: pick([
          'completed',
          'completed',
          'completed',
          'pending',
          'failed',
          'refunded',
        ]), // 75% completed
        transactionId: `TX${randomInt(100000, 999999)}`,
        blockchainTxHash:
          Math.random() > 0.7 ? `0x${Math.random().toString(16).slice(2, 66)}` : undefined,
        purchaseDate: new Date(Date.now() - randomInt(0, 30) * 24 * 60 * 60 * 1000), // Zadnjih 30 dni
      },

      status: pick(['active', 'active', 'active', 'used']), // 75% active
    };
  });
};

// Popravi generateMessages da uporablja concerts
export const generateMessages = (users, concerts, count = 100) => {
  return Array.from({ length: count }).map(() => {
    const concert = pick(concerts);
    const user = pick(users);

    const messages = [
      'Kdaj se začne koncert?',
      'Ali je še kaj vstopnic?',
      'Super koncert, komaj čakam! 🎉',
      'Kje je točna lokacija?',
      'Ali je prevoz vključen?',
      'Kako pride do dvorane?',
      'Je kakšna dodatna oprema potrebna?',
      'Hvala za organizacijo! ❤️',
      'Ali bo kak meet & greet?',
      'Kdaj bodo objavljene fotografije?',
    ];

    return {
      concert: concert._id,
      user: user._id,
      message: pick(messages),
      timestamp: new Date(concert.date.getTime() - randomInt(1, 30) * 24 * 60 * 60 * 1000), // Do 30 dni pred koncertom
    };
  });
};

export const generateContacts = (count = 10) => {
  const subjects = [
    'Težava pri nakupu vstopnice',
    'Težave s prijavo',
    'AI priporočila',
    'Splošno vprašanje',
    'Drugo',
  ];

  const messages = [
    'Imam težave z nakupom vstopnice. Prosim za pomoč.',
    'Ne morem se prijaviti v svoj račun.',
    'Kako delujejo AI priporočila?',
    'Kdaj bo naslednji koncert?',
    'Ali lahko dobim račun za nakup?',
  ];

  return Array.from({ length: count }).map((_, i) => ({
    name: `${pick(sampleFirst)} ${pick(sampleLast)}`,
    email: `contact${i}@mail.com`,
    subject: pick(subjects),
    message: pick(messages),
    status: pick(['new', 'new', 'in-progress', 'resolved']), // 50% new
    createdAt: new Date(Date.now() - randomInt(0, 60) * 24 * 60 * 60 * 1000), // Zadnjih 60 dni
  }));
};

export const generateAnalytics = (concerts, artists) => {
  const analyticsRecords = [];

  // 1. CUMULATIVE analytics (celotni podatki)
  const topConcerts = concerts.slice(0, 5).map((concert, index) => ({
    concert: concert._id,
    ticketsSold: randomInt(150, 500) - index * 20,
  }));

  const topArtists = artists.slice(0, 5).map((artist, index) => ({
    artist: artist._id,
    followers: randomInt(200, 800) - index * 50,
  }));

  analyticsRecords.push({
    date: new Date(),
    totalUsers: randomInt(800, 1500),
    activeUsers: randomInt(200, 500),
    totalConcerts: randomInt(150, 300),
    activeConcerts: randomInt(30, 80),
    totalArtists: randomInt(80, 150),
    ticketsSold: randomInt(3000, 8000),
    revenue: randomInt(50000, 200000),
    timeframe: 'cumulative',
    topConcerts: topConcerts,
    topArtists: topArtists,
  });

  // 2. MONTHLY analytics (zadnjih 12 mesecev)
  const currentDate = new Date();
  for (let i = 11; i >= 0; i--) {
    const monthDate = new Date(currentDate);
    monthDate.setMonth(monthDate.getMonth() - i);
    monthDate.setDate(1); // Prvi dan v mesecu
    monthDate.setHours(0, 0, 0, 0);

    // Generiraj realistične podatke - rast čez čas
    const baseRevenue = 1000 + (11 - i) * 150; // Rast od 1000 do ~2650
    const baseTickets = 30 + (11 - i) * 5; // Rast od 30 do ~85

    analyticsRecords.push({
      date: monthDate,
      totalUsers: 0, // Za monthly ne potrebujemo cumulative podatkov
      activeUsers: randomInt(50, 150),
      totalConcerts: 0,
      activeConcerts: randomInt(2, 8),
      totalArtists: 0,
      ticketsSold: randomInt(baseTickets, baseTickets + 30),
      revenue: randomInt(baseRevenue, baseRevenue + 500),
      timeframe: 'monthly',
      topConcerts: [],
      topArtists: [],
    });
  }

  return analyticsRecords;
};

// Funkcija ki napolni followers/followedArtists relacije
export const assignFollowers = (users, artists) => {
  const updates = {
    users: [],
    artists: [],
  };

  // Vsak user followaj 2-8 naključnih artistov
  users.forEach((user) => {
    const numArtistsToFollow = randomInt(20, 30);
    const artistsToFollow = pickMany(artists, numArtistsToFollow);

    updates.users.push({
      userId: user._id,
      followedArtists: artistsToFollow.map((a) => a._id),
    });

    // Dodaj userja v followers vsakega artista
    artistsToFollow.forEach((artist) => {
      const existingArtistUpdate = updates.artists.find(
        (a) => a.artistId.toString() === artist._id.toString(),
      );
      if (existingArtistUpdate) {
        existingArtistUpdate.followers.push(user._id);
      } else {
        updates.artists.push({
          artistId: artist._id,
          followers: [user._id],
        });
      }
    });
  });

  return updates;
};
