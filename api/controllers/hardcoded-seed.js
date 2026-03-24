import mongoose from 'mongoose';
import User from '../models/users.js';
import Artist from '../models/artists.js';
import Concert from '../models/concerts.js';
import Ticket from '../models/tickets.js';
import Message from '../models/messages.js';
import Contact from '../models/contacts.js';
import Analytics from '../models/analytics.js';
import LLMBlueprint from '../models/blueprint.js';
import bcrypt from 'bcryptjs';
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
 * HARD-CODED SEED DATA IMPORT
 * Uvozi realne, ročno nAPPsane podatke namesto random generiranih
 */
const importHardcodedData = async (req, res) => {
  try {
    console.log('🔥 Importing HARD-CODED seed data...');

    // CLEAN EXISTING DATA FIRST (documents + indexes)
    const collections = mongoose.connection.collections;

    for (const name in collections) {
      try {
        await collections[name].deleteMany();
        await collections[name].dropIndexes();
      } catch (e) {
        if (!e.message.includes('ns not found')) {
          console.log(`Index drop error in ${name}:`, e.message);
        }
      }
    }

    // ========================================
    // 1. USTVARI ADMIN UPORABNIKA
    // ========================================
    console.log('👤 Creating admin user...');

    // Hardhat node Account #0 - Admin (skrbnik sistema in prejemnik plačil)
    const ADMIN_WALLET = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

    const adminUser = await User.create({
      firstName: 'Admin',
      lastName: 'Glavnik',
      username: 'admin_1',
      email: 'admin@koncerti.net',
      password: 'password123',
      role: 'admin',
      status: 'active',
      profileImage: `${APP_URL}/uploads/users/default-avatar.png`,
      blockchainWallet: ADMIN_WALLET,
      loyaltyPoints: 500,
      accountSecurity: {
        emailVerified: true,
        twoFactorEnabled: false,
      },
      notifications: { concerts: true, artists: true, promotions: true },
    });
    console.log('✅ Admin user created:', adminUser._id, '| Wallet:', ADMIN_WALLET);

    // ========================================
    // 2. USTVARI 30 UPORABNIKOV
    // ========================================
    console.log('👥 Creating 30 users...');

    // Hardhat node Accounts #1-20 (19 uporabnikov + admin že ima #0)
    const HARDHAT_WALLETS = [
      '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', // Account #1 - Janez Novak
      '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC', // Account #2 - Ana Kovač
      '0x90F79bf6EB2c4f870365E785982E1f101E93b906', // Account #3 - Marko Horvat
      '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65', // Account #4 - Eva Zupan
      '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc', // Account #5 - Tim Potočnik
      '0x976EA74026E726554dB657fA54763abd0C3a0aa9', // Account #6 - Sara Krajnc
      '0x14dC79964da2C08b23698B3D3cc7Ca32193d9955', // Account #7 - Luka Vidmar
      '0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f', // Account #8 - Nika Mlakar
      '0xa0Ee7A142d267C1f36714E4a8F75612F20a79720', // Account #9 - Gregor Bernik
      '0xBcd4042DE499D14e55001CcbB24a551F3b954096', // Account #10 - Maja Golob
      '0x71bE63f3384f5fb98995898A86B02Fb2426c5788', // Account #11 - Peter Kos
      '0xFABB0ac9d68B0B445fB7357272Ff202C5651694a', // Account #12 - Nina Šulc
      '0x1CBd3b2770909D4e10f157cABC84C7264073C9Ec', // Account #13 - David Bizjak
      '0xdF3e18d64BC6A983f673Ab319CCaE4f1a57C7097', // Account #14 - Katja Lampret
      '0xcd3B766CCDd6AE721141F452C550Ca635964ce71', // Account #15 - Matej Hribar
      '0x2546BcD3c84621e976D8185a91A922aE77ECEc30', // Account #16 - Tina Kranjec
      '0xbDA5747bFD65F08deb54cb465eB87D40e51B197E', // Account #17 - Miha Rozman
      '0xdD2FD4581271e230360230F9337D5c0430Bf44C0', // Account #18 - Petra Debeljak
      '0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199', // Account #19 - Žan Pogačnik
    ];

    const userNames = [
      { first: 'Janez', last: 'Novak', email: 'janez.novak@gmail.com', username: 'janez_n' },
      { first: 'Ana', last: 'Kovač', email: 'ana.kovac@outlook.com', username: 'ana_k' },
      { first: 'Marko', last: 'Horvat', email: 'marko.horvat@yahoo.com', username: 'marko_h' },
      { first: 'Eva', last: 'Zupan', email: 'eva.zupan@gmail.com', username: 'eva_z' },
      { first: 'Tim', last: 'Potočnik', email: 'tim.potocnik@hotmail.com', username: 'tim_p' },
      { first: 'Sara', last: 'Krajnc', email: 'sara.krajnc@gmail.com', username: 'sara_k' },
      { first: 'Luka', last: 'Vidmar', email: 'luka.vidmar@gmail.com', username: 'luka_v' },
      { first: 'Nika', last: 'Mlakar', email: 'nika.mlakar@outlook.com', username: 'nika_m' },
      { first: 'Gregor', last: 'Bernik', email: 'gregor.bernik@gmail.com', username: 'gregor_b' },
      { first: 'Maja', last: 'Golob', email: 'maja.golob@yahoo.com', username: 'maja_g' },
      { first: 'Peter', last: 'Kos', email: 'peter.kos@gmail.com', username: 'peter_k' },
      { first: 'Nina', last: 'Šulc', email: 'nina.sulc@gmail.com', username: 'nina_s' },
      { first: 'David', last: 'Bizjak', email: 'david.bizjak@hotmail.com', username: 'david_b' },
      { first: 'Katja', last: 'Lampret', email: 'katja.lampret@gmail.com', username: 'katja_l' },
      { first: 'Matej', last: 'Hribar', email: 'matej.hribar@outlook.com', username: 'matej_h' },
      { first: 'Tina', last: 'Kranjec', email: 'tina.kranjec@gmail.com', username: 'tina_k' },
      { first: 'Miha', last: 'Rozman', email: 'miha.rozman@yahoo.com', username: 'miha_r' },
      { first: 'Petra', last: 'Debeljak', email: 'petra.debeljak@gmail.com', username: 'petra_d' },
      { first: 'Žan', last: 'Pogačnik', email: 'zan.pogacnik@gmail.com', username: 'zan_p' },
      { first: 'Anja', last: 'Perko', email: 'anja.perko@outlook.com', username: 'anja_p' },
      { first: 'Simon', last: 'Hafner', email: 'simon.hafner@gmail.com', username: 'simon_h' },
      { first: 'Urška', last: 'Cvetek', email: 'urska.cvetek@hotmail.com', username: 'urska_c' },
      { first: 'Rok', last: 'Jazbec', email: 'rok.jazbec@gmail.com', username: 'rok_j' },
      { first: 'Klara', last: 'Furlan', email: 'klara.furlan@gmail.com', username: 'klara_f' },
      { first: 'Blaž', last: 'Vončina', email: 'blaz.voncina@outlook.com', username: 'blaz_v' },
      { first: 'Lara', last: 'Celestina', email: 'lara.celestina@gmail.com', username: 'lara_c' },
      { first: 'Gašper', last: 'Bergant', email: 'gasper.bergant@yahoo.com', username: 'gasper_b' },
      { first: 'Iza', last: 'Mencinger', email: 'iza.mencinger@gmail.com', username: 'iza_m' },
      { first: 'Nejc', last: 'Toplak', email: 'nejc.toplak@gmail.com', username: 'nejc_t' },
      { first: 'Živa', last: 'Kastelic', email: 'ziva.kastelic@outlook.com', username: 'ziva_k' },
    ];

    const users = await User.insertMany(
      userNames.map((u, i) => ({
        firstName: u.first,
        lastName: u.last,
        username: u.username,
        email: u.email,
        password: bcrypt.hashSync('password123', 12),
        role: 'user',
        status: i === 29 ? 'blocked' : 'active', // Zadnji user je blocked
        loyaltyPoints: Math.floor(Math.random() * 300),
        profileImage: `${APP_URL}/uploads/users/default-avatar.png`,
        blockchainWallet: i < HARDHAT_WALLETS.length ? HARDHAT_WALLETS[i] : null, // Prvi 19 dobi Hardhat wallet
        accountSecurity: {
          emailVerified: i < 25, // Prvih 25 je verified
          twoFactorEnabled: false,
        },
        notifications: {
          concerts: true,
          artists: i % 2 === 0,
          promotions: i % 3 === 0,
        },
      })),
    );
    console.log('✅ 30 users created (19 with Hardhat wallets)');

    // ========================================
    // 3. USTVARI 30 ARTISTOV
    // ========================================
    console.log('🎤 Creating 30 artists...');
    const artistsData = [
      {
        name: 'Joker Out',
        genre: ['rock', 'indie rock'],
        bio: 'Slovenska rock skupina, ki je zaslovela na Evroviziji 2023. Njihov hit "Carpe Diem" je postal himna mlade generacije.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        spotifyUrl: 'https://open.spotify.com/artist/4TbdKCTBSC0zlROp2pUqD8',
        featured: true,
      },
      {
        name: 'Magnifico',
        genre: ['pop', 'dance'],
        bio: 'Legendarni slovenski pop artist, znan po hitu "Silvija" in energičnih nastopih.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Siddharta',
        genre: ['alternative rock', 'electronic'],
        bio: 'Ena najuspešnejših slovenskih rock skupin z več kot 25 leti kariere.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Nipke',
        genre: ['pop', 'electronic'],
        bio: 'Mlada slovenska pop skupina, ki osvaja srca poslušalcev z modernim zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Laibach',
        genre: ['industrial', 'experimental'],
        bio: 'Mednarodno priznana slovenska industrial skupina z več kot 40 leti kariere.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Big Foot Mama',
        genre: ['rock', 'funk rock'],
        bio: 'Kultna slovenska rock skupina, znana po energičnih nastopih.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Perpetuum Jazzile',
        genre: ['jazz', 'vocal'],
        bio: 'Svetovalno znani slovenski a cappella zbor.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'MRFY',
        genre: ['pop', 'r&b'],
        bio: 'Mlada slovenska pop zvezdnica z močnim vokalom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Bratko',
        genre: ['rap', 'hip-hop'],
        bio: 'Eden najbolj priljubljenih slovenskih raperjev mlajše generacije.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Repetitor',
        genre: ['punk rock', 'noise rock'],
        bio: 'Srbska punk rock skupina z ostrimi besedili in glasnim zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Dubioza Kolektiv',
        genre: ['reggae', 'ska', 'punk'],
        bio: 'Bosanska ska-punk skupina, znana po družbeno kritičnih besedilih.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'S.A.R.S.',
        genre: ['rock', 'alternative'],
        bio: 'Srbska rock skupina s političnimi in družbenimi temami.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Viagra Boys',
        genre: ['punk rock', 'post-punk'],
        bio: 'Švedska punk skupina z ekscentričnim nastopom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Fontaines D.C.',
        genre: ['post-punk', 'indie rock'],
        bio: 'Irska post-punk skupina, ki osvaja svetovno sceno.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'IDLES',
        genre: ['punk rock', 'post-punk'],
        bio: 'Britanska punk skupina z močnimi družbeno-političnimi sporočili.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Arctic Monkeys',
        genre: ['indie rock', 'alternative'],
        bio: 'Legendarna britanska indie rock skupina.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'The 1975',
        genre: ['pop rock', 'indie pop'],
        bio: 'Britanska pop rock skupina z eksperimentalnim pristopom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Parcels',
        genre: ['electronic', 'disco'],
        bio: 'Avstralska elektronska skupina s funky zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Khruangbin',
        genre: ['psychedelic', 'funk'],
        bio: 'Teksaška psihedelična skupina z globalnim zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Confidence Man',
        genre: ['electronic', 'dance'],
        bio: 'Avstralski elektronski duo z divjimi nastopi.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'King Gizzard & The Lizard Wizard',
        genre: ['psychedelic rock', 'progressive'],
        bio: 'Avstralska psihedelična rock skupina z neverjetno produktivnostjo.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Tame Impala',
        genre: ['psychedelic', 'electronic'],
        bio: 'Kevin Parker projekt, ki je redefiniral psihedelični rock.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Dua Lipa',
        genre: ['pop', 'dance-pop'],
        bio: 'Svetovna pop ikona z več Grammy nagradami.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'The Weeknd',
        genre: ['r&b', 'pop'],
        bio: 'Kanadski R&B superstar z edinstvenim vokalom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Billie Eilish',
        genre: ['pop', 'alternative'],
        bio: 'Mlada pop senzacija z minimalistično produkcijo.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Fred again..',
        genre: ['electronic', 'house'],
        bio: 'Britanski elektronski producent, ki osvaja festivale.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: true,
      },
      {
        name: 'Bicep',
        genre: ['electronic', 'techno'],
        bio: 'Severnoirski elektronski duo z epskimi nastopi.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Caribou',
        genre: ['electronic', 'indie'],
        bio: 'Kanadski elektronski producent Dan Snaith.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Four Tet',
        genre: ['electronic', 'experimental'],
        bio: 'Britanski producent Kieran Hebden z inovativnim zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
      {
        name: 'Overmono',
        genre: ['electronic', 'breakbeat'],
        bio: 'Britanski elektronski duo z energičnim zvokom.',
        image: `${APP_URL}/uploads/artists/default-artist.png`,
        featured: false,
      },
    ];

    const artists = await Artist.insertMany(
      artistsData.map((a, i) => ({
        ...a,
        followerCount: Math.floor(Math.random() * 5000) + 500,
        createdBy: adminUser._id,
      })),
    );
    console.log('✅ 30 artists created');

    // ========================================
    // 4. ASSIGN FOLLOWERS (Users follow artists)
    // ========================================
    console.log('🔗 Assigning followers...');
    const followerUpdates = { users: [], artists: [] };

    users.forEach((user, userIndex) => {
      // Vsak user followaj 5-15 artistov
      const numToFollow = Math.floor(Math.random() * 11) + 5;
      const artistsToFollow = artists.sort(() => 0.5 - Math.random()).slice(0, numToFollow);

      followerUpdates.users.push({
        userId: user._id,
        followedArtists: artistsToFollow.map((a) => a._id),
      });

      artistsToFollow.forEach((artist) => {
        const existingUpdate = followerUpdates.artists.find(
          (a) => a.artistId.toString() === artist._id.toString(),
        );
        if (existingUpdate) {
          existingUpdate.followers.push(user._id);
        } else {
          followerUpdates.artists.push({
            artistId: artist._id,
            followers: [user._id],
          });
        }
      });
    });

    for (const update of followerUpdates.users) {
      await User.findByIdAndUpdate(update.userId, {
        followedArtists: update.followedArtists,
      });
    }

    for (const update of followerUpdates.artists) {
      await Artist.findByIdAndUpdate(update.artistId, {
        followers: update.followers,
        followerCount: update.followers.length,
      });
    }
    console.log('✅ Followers assigned');

    // ========================================
    // 5. USTVARI 30 KONCERTOV
    // ========================================
    console.log('🎸 Creating 30 concerts...');
    const concertDates = [
      new Date('2026-01-15T20:00:00'),
      new Date('2026-01-22T21:00:00'),
      new Date('2026-02-05T19:30:00'),
      new Date('2026-02-14T20:00:00'),
      new Date('2026-02-28T21:00:00'),
      new Date('2026-03-07T20:00:00'),
      new Date('2026-03-15T19:00:00'),
      new Date('2026-03-22T20:30:00'),
      new Date('2026-04-03T21:00:00'),
      new Date('2026-04-12T20:00:00'),
      new Date('2026-04-20T19:30:00'),
      new Date('2026-05-01T20:00:00'),
      new Date('2026-05-10T21:00:00'),
      new Date('2026-05-18T20:00:00'),
      new Date('2026-05-25T19:00:00'),
      new Date('2026-06-05T20:30:00'),
      new Date('2026-06-14T21:00:00'),
      new Date('2026-06-21T20:00:00'),
      new Date('2026-07-03T19:30:00'),
      new Date('2026-07-12T20:00:00'),
      new Date('2026-07-25T21:00:00'),
      new Date('2026-08-08T20:00:00'),
      new Date('2026-08-15T19:00:00'),
      new Date('2026-08-22T20:30:00'),
      new Date('2026-09-05T21:00:00'),
      new Date('2026-09-19T20:00:00'),
      new Date('2026-10-03T19:30:00'),
      new Date('2026-10-17T20:00:00'),
      new Date('2026-11-07T21:00:00'),
      new Date('2026-11-21T20:00:00'),
    ];

    const venues = [
      {
        name: 'Arena Stožice',
        address: 'Vojkova cesta 100',
        city: 'Ljubljana',
        country: 'Slovenia',
        coordinates: { lat: 46.0569, lng: 14.5058 },
      },
      {
        name: 'Hala Tivoli',
        address: 'Celovška cesta 25',
        city: 'Ljubljana',
        country: 'Slovenia',
        coordinates: { lat: 46.0514, lng: 14.4989 },
      },
      {
        name: 'Cvetličarna',
        address: 'Trg Mladinskih delovnih brigad 1',
        city: 'Ljubljana',
        country: 'Slovenia',
        coordinates: { lat: 46.045, lng: 14.5059 },
      },
      {
        name: 'Kino Šiška',
        address: 'Trg prekomorskih brigad 3',
        city: 'Ljubljana',
        country: 'Slovenia',
        coordinates: { lat: 46.0642, lng: 14.4936 },
      },
      {
        name: 'Dvorana Tabor',
        address: 'Mladinska ulica 24',
        city: 'Maribor',
        country: 'Slovenia',
        coordinates: { lat: 46.5547, lng: 15.6467 },
      },
      {
        name: 'Celjski dom',
        address: 'Krekov trg 3',
        city: 'Celje',
        country: 'Slovenia',
        coordinates: { lat: 46.2311, lng: 15.2678 },
      },
      {
        name: 'Stara elektrarna',
        address: 'Cesta Staneta Žagarja 37',
        city: 'Kranj',
        country: 'Slovenia',
        coordinates: { lat: 46.2437, lng: 14.3561 },
      },
      {
        name: 'Cankarjev dom',
        address: 'Prešernova cesta 10',
        city: 'Ljubljana',
        country: 'Slovenia',
        coordinates: { lat: 46.0498, lng: 14.5058 },
      },
    ];

    const concerts = [];
    for (let i = 0; i < 30; i++) {
      const artist = artists[i % artists.length];
      const venue = venues[i % venues.length];

      concerts.push({
        title: `${artist.name} - Live in ${venue.city} 2026`,
        artists: [artist._id],
        venue: venue,
        date: concertDates[i],
        ticketTypes: [
          {
            type: 'standard',
            price: 45 + i * 2,
            total: 500,
            available: 500 - Math.floor(Math.random() * 200),
          },
          {
            type: 'vip',
            price: 95 + i * 3,
            total: 100,
            available: 100 - Math.floor(Math.random() * 50),
          },
          {
            type: 'standing',
            price: 35 + i,
            total: 300,
            available: 300 - Math.floor(Math.random() * 150),
          },
        ],
        transportOptions: [
          {
            lineName: 'Avtobus Ljubljana',
            stops: [
              {
                city: 'Ljubljana',
                departureTime: new Date(concertDates[i].getTime() - 4 * 60 * 60 * 1000),
                address: 'Avtobusna postaja Ljubljana',
                order: 1,
              },
              {
                city: venue.city === 'Ljubljana' ? 'Postojna' : venue.city,
                departureTime: new Date(concertDates[i].getTime() - 2 * 60 * 60 * 1000),
                address: venue.address,
                order: 2,
              },
            ],
            price: 25,
            total: 50,
            available: 50 - Math.floor(Math.random() * 30),
          },
          {
            lineName: 'Avtobus Maribor',
            stops: [
              {
                city: 'Maribor',
                departureTime: new Date(concertDates[i].getTime() - 3 * 60 * 60 * 1000),
                address: 'Avtobusna postaja Maribor',
                order: 1,
              },
              {
                city: venue.city,
                departureTime: new Date(concertDates[i].getTime() - 1 * 60 * 60 * 1000),
                address: venue.address,
                order: 2,
              },
            ],
            price: 30,
            total: 40,
            available: 40 - Math.floor(Math.random() * 20),
          },
        ],
        genre: artist.genre,
        description: `Pridružite se nam na nepozabnem koncertu ${artist.name} v ${venue.city}! ${artist.bio} Ne zamudite tega izjemnega dogodka, kjer bomo doživeli najboljše uspešnice in novo glasbo.`,
        program: `18:00 - Odprtje vrat\n19:00 - Predskupina\n20:30 - ${artist.name}\n22:30 - Zaključek`,
        image: [`${APP_URL}/uploads/concerts/default-concert.jpg`],
        status: i >= 28 ? 'sold-out' : i === 27 ? 'cancelled' : 'active',
        featured: i % 5 === 0,
        concertTicketsSold: Math.floor(Math.random() * 300),
        viewCount: Math.floor(Math.random() * 2000) + 100,
        createdBy: adminUser._id,
      });
    }

    const createdConcerts = await Concert.insertMany(concerts);
    console.log('✅ 30 concerts created');

    // ========================================
    // 6. USTVARI 100 TICKETOV
    // ========================================
    console.log('🎫 Creating 100 tickets...');
    const tickets = [];
    for (let i = 0; i < 100; i++) {
      const concert = createdConcerts[i % createdConcerts.length];
      const user = users[i % users.length];
      const ticketType = concert.ticketTypes[i % concert.ticketTypes.length];
      const quantity = Math.floor(Math.random() * 3) + 1;

      const ticketIncluded = i < 95; // 95% ima vstopnico
      const transportIncluded = i < 60; // 60% ima transport

      let ticketPrice = ticketIncluded ? ticketType.price * quantity : 0;
      let transportPrice = 0;
      let transportDetails = undefined;

      if (transportIncluded && concert.transportOptions.length > 0) {
        const transport = concert.transportOptions[i % concert.transportOptions.length];
        transportPrice = transport.price * quantity;
        transportDetails = {
          lineName: transport.lineName,
          boardingStop: transport.stops[0],
          transportPrice: transport.price,
        };
      }

      const loyaltyPointsUsed = i % 10 === 0 ? 20 : 0;
      const totalPrice = ticketPrice + transportPrice - loyaltyPointsUsed;
      const loyaltyPointsEarned = Math.floor(totalPrice * 0.1);

      const paymentMethods = ['credit-card', 'blockchain'];
      const paymentStatuses = ['completed', 'completed', 'completed', 'pending', 'failed'];

      tickets.push({
        user: user._id,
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
          paymentMethod: paymentMethods[i % paymentMethods.length],
          paymentStatus: paymentStatuses[i % paymentStatuses.length],
          transactionId: `TX${String(100000 + i).padStart(6, '0')}`,
          blockchainTxHash:
            i % 2 === 0
              ? `0x${Math.random().toString(16).slice(2, 66).padEnd(64, '0')}`
              : undefined,
          purchaseDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        },
        status: i < 90 ? 'active' : 'used',
      });
    }

    const createdTickets = await Ticket.insertMany(tickets);
    console.log('✅ 100 tickets created');

    // ========================================
    // 7. USTVARI 150 MESSAGES
    // ========================================
    console.log('💬 Creating 150 messages...');
    const messageTemplates = [
      'Kdaj se začne koncert?',
      'Ali je še kaj vstopnic na voljo?',
      'Super, komaj čakam! 🎉',
      'Kje je točna lokacija dvorane?',
      'Ali je prevoz vključen v ceno?',
      'Kako pridem do mestnega centra?',
      'Je kakšna garderoba na voljo?',
      'Ali lahko prinesem fotoaparat?',
      'Hvala za organizacijo! ❤️',
      'Kdaj objavljate program?',
      'Ali bo kak meet & greet?',
      'Kako dolgo traja koncert?',
      'Je parking v bližini?',
      'Ali je dvorana dostopna za invalide?',
      'Kje lahko kupim merchandise?',
      'Super vzdušje! 🔥',
      'Najboljši koncert do sedaj!',
      'Kdaj bodo na voljo fotografije?',
      'Ali bo snemanje dovoljeno?',
      'Hvala za nezabaven večer!',
    ];

    const messages = [];
    for (let i = 0; i < 150; i++) {
      const concert = createdConcerts[i % createdConcerts.length];
      const user = users[i % users.length];

      messages.push({
        concert: concert._id,
        user: user._id,
        message: messageTemplates[i % messageTemplates.length],
        timestamp: new Date(concert.date.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      });
    }

    await Message.insertMany(messages);
    console.log('✅ 150 messages created');

    // ========================================
    // 8. USTVARI 300 CONTACTS
    // ========================================
    console.log('📧 Creating 300 contacts...');
    const contactSubjects = [
      'Težava pri nakupu vstopnice',
      'Vprašanje o povračilu',
      'Težave s prijavo',
      'Pozabljeno geslo',
      'Sprememba podatkov',
      'AI priporočila ne delujejo',
      'Spotify povezava',
      'Vprašanje o transportu',
      'Splošno vprašanje',
      'Predlog za izboljšavo',
      'Tehnična težava',
      'Pritožba',
      'Pohvala',
      'Zahteva za podatke',
      'Drugo',
    ];

    const contactMessages = [
      'Imam težave z nakupom vstopnice. Ko kliknem na "Kupi", se ne zgodi nič. Prosim za pomoč.',
      'Kupil sem vstopnico za napačen datum. Ali lahko zahtevam povračilo?',
      'Ne morem se prijaviti v svoj račun. Piše, da je geslo napačno, čeprav sem prepričan, da je pravilno.',
      'Pozabil sem geslo in ne dobim e-pošte za ponastavitev. Kaj naj naredim?',
      'Rad bi spremenil svoj e-poštni naslov. Kako to storim?',
      'AI priporočila mi prikazujejo popolnoma napačne koncerte. Poslušam metal, prikazuje mi pa popse.',
      'Kako povežem svoj Spotify račun?',
      'Ali je transport vključen v ceno vstopnice ali ga moram kupiti posebej?',
      'Kdaj bodo na voljo vstopnice za naslednje leto?',
      'Predlagam, da dodate filter po žanru na strani s koncerti.',
      'Stran se ne naloži pravilno na mojem telefonu.',
      'Kupil sem VIP vstopnico, a nisem dobil obljubljenih ugodnosti.',
      'Hvala za odličen koncert prejšnji teden! Vse je bilo super organizirano.',
      'Rad bi dostop do vseh mojih osebnih podatkov v skladu z GDPR.',
      'Aliimate partnerstvo z določenimi hoteli za nočitve?',
    ];

    const contacts = [];
    for (let i = 0; i < 300; i++) {
      const statusOptions = ['new', 'new', 'new', 'in-progress', 'resolved', 'resolved'];

      contacts.push({
        name: `${userNames[i % userNames.length].first} ${userNames[i % userNames.length].last}`,
        email: userNames[i % userNames.length].email,
        subject: contactSubjects[i % contactSubjects.length],
        message: contactMessages[i % contactMessages.length],
        status: statusOptions[i % statusOptions.length],
        createdAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
      });
    }

    await Contact.insertMany(contacts);
    console.log('✅ 300 contacts created');

    // ========================================
    // 9. USTVARI ANALYTICS (based on real data)
    // ========================================
    console.log('📊 Creating analytics...');

    // Top 5 concerts by tickets sold
    const concertsWithTickets = await Ticket.aggregate([
      { $group: { _id: '$concert', count: { $sum: '$quantity' } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    const topConcerts = concertsWithTickets.map((c) => ({
      concert: c._id,
      ticketsSold: c.count,
    }));

    // Top 5 artists by followers
    const topArtistsList = artists
      .sort((a, b) => b.followerCount - a.followerCount)
      .slice(0, 5)
      .map((a) => ({
        artist: a._id,
        followers: a.followerCount,
      }));

    // Calculate totals
    const totalTicketsSold = await Ticket.countDocuments();
    const totalRevenue = createdTickets.reduce((sum, t) => sum + t.totalPrice, 0);

    // Calculate exact counts from database
    const totalUsersCount = await User.countDocuments();
    const activeUsersCount = await User.countDocuments({ status: 'active' });
    const totalConcertsCount = await Concert.countDocuments();
    const activeConcertsCount = await Concert.countDocuments({
      status: 'active',
      date: { $gte: new Date() }, // Only future concerts
    });
    const totalArtistsCount = await Artist.countDocuments();

    console.log(
      `📊 Counts: Users ${totalUsersCount}/${activeUsersCount}, Concerts ${totalConcertsCount}/${activeConcertsCount}, Artists ${totalArtistsCount}`,
    );

    const analyticsRecords = [
      {
        date: new Date(),
        totalUsers: totalUsersCount,
        activeUsers: activeUsersCount,
        totalConcerts: totalConcertsCount,
        activeConcerts: activeConcertsCount,
        totalArtists: totalArtistsCount,
        ticketsSold: totalTicketsSold,
        revenue: totalRevenue,
        timeframe: 'cumulative',
        topConcerts: topConcerts,
        topArtists: topArtistsList,
      },
    ];

    // Hard kodirano, ker drugače se ne vidi kakšen je graf
    for (let i = 11; i >= 0; i--) {
      const monthDate = new Date();
      monthDate.setMonth(monthDate.getMonth() - i);
      monthDate.setDate(1);
      monthDate.setHours(0, 0, 0, 0);

      const monthTickets = Math.floor((totalTicketsSold / 12) * (1 + Math.random() * 0.3));
      const monthRevenue = Math.floor((totalRevenue / 12) * (1 + Math.random() * 0.3));

      analyticsRecords.push({
        date: monthDate,
        totalUsers: 0,
        activeUsers: Math.floor(29 * (0.7 + Math.random() * 0.3)),
        totalConcerts: 0,
        activeConcerts: Math.floor(Math.random() * 5) + 1,
        totalArtists: 0,
        ticketsSold: monthTickets,
        revenue: monthRevenue,
        timeframe: 'monthly',
        topConcerts: [],
        topArtists: [],
      });
    }

    await Analytics.insertMany(analyticsRecords);
    console.log('✅ Analytics created');

    // ========================================
    // 10. USTVARI BLUEPRINTS (Model schemas)
    // ========================================
    console.log('📋 Creating blueprints...');

    const blueprints = [
      {
        name: 'Concert Program Template',
        type: 'program',
        template: `Program koncerta:
Odhod z avtobusom na dan koncerta iz:
- Ljubljane (parkirišče pred Odisejo v BTC-ju) ob 15.30 uri
- Grosuplja (bencinski servis Logo zraven izvoza na avtocesto) ob 15.50 uri
- Novega mesta (avtobusno postajališče ob glavni cesti pred Qlandijo - Supernovo) ob 16.20 uri
- Čateža (počivališče Grič na avtocesti) ob 17.00 uri

Prihod na lokacijo približno 2 uri pred koncertom.
Do začetka koncerta prosto za raziskovanje okolice.

18:00 - Odprtje vrat
19:00 - Predskupina
20:30 - Glavni nastop
22:30 - Zaključek koncerta

Odhod iz lokacije pol ure po koncu koncerta.
V odhodna mesta pridemo v nočnih urah.`,
        genre: 'general',
        description: 'Splošna predloga za program koncerta z avtobusnim prevozom',
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Rock Concert Description Template',
        type: 'description',
        template: `Pridružite se nam na nepozabnem rock koncertu!

Ta dogodek bo postreglo z vrhunskim nastopom, ki bo navdušil vse ljubitelje rock glasbe. 
Pričakujte energični nastop, polno novih in starih hitov ter nepozabno vzdušje.

Vstopnice so omejene, zato si zagotovite svoje mesto čim prej!

Dodatne informacije:
- Dvorana je dostopna za invalide
- Garderoba je na voljo
- Bar z osvežilnimi pijačami in prigrizki
- Prodaja merchandise artiklov

Ne zamudite tega izjemnega dogodka!`,
        genre: 'rock',
        description: 'Predloga opisa za rock koncerte',
        isActive: true,
        usageCount: 0,
      },
    ];

    await LLMBlueprint.insertMany(blueprints);
    console.log('✅ Blueprints created');

    // ========================================
    // 11. USTVARI 30 PROGRAMOV KONCERTOV (RAG DATA)
    // ========================================
    console.log('📝 Creating 30 concert program blueprints for RAG...');

    const programBlueprints = [
      // ==================== ZAGREB (HRVAŠKA) ====================
      {
        name: 'Rock Concert Zagreb - Bus Route',
        type: 'program',
        genre: 'rock',
        description: 'Avtobusni program za rock koncerte v Zagrebu z večimi postajami',
        template: `Program koncerta

Odhod z avtobusom na dan koncerta iz:
- Ljubljane (parkirišče pred Odisejo v BTC-ju) ob 15.30 uri
- Grosuplja (bencinski servis Logo zraven izvoza na avtocesto) ob 15.50 uri
- Novega mesta (avtobusno postajališče ob glavni cesti pred Qlandijo - Supernovo) ob 16.20 uri
- Čateža (počivališče Grič na avtocesti) ob 17.00 uri

V Zagreb prispemo okoli 18.30 ure. Do začetka koncerta prosto za raziskovanje mesta.

19:00 - Odprtje vrat dvorane
20:00 - Predskupina
21:30 - Glavni nastop
23:30 - Konec koncerta

Odhod iz Zagreba pol ure po koncu koncerta. V odhodna mesta pridemo v zgodnjih jutranjih urah.

Pomembno: Obvezno imejte s seboj veljaven osebni dokument za mejo!`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Pop Festival Zagreb - Express Route',
        type: 'program',
        genre: 'pop',
        description: 'Hitri avtobusni program za pop festivale v Zagrebu',
        template: `Festival Program

Direktna avtobusna linija:
- Ljubljana (avtobusna postaja) - odhod ob 14.00 uri
- Zagreb (glavni trg) - prihod ob 16.30 uri

Prosto do začetka festivala. Priporočamo obisk stare mestne četrti in Dolac tržnice.

Festival urnik:
17:00 - Odprtje festivalskega območja
18:00 - Prvi nastopi na stranskih odrih
20:00 - Glavni oder - zvezde večera
23:00 - DJ set
01:00 - Zaključek

Povratek v zgodnjih jutranjih urah (odhod ob 02.00, prihod v Ljubljano ob 04.30).

Napotki: Vzemite si udobno obutev, festivalno zapestnico prejmete na lokaciji.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== BEOGRAD (SRBIJA) ====================
      {
        name: 'Electronic Music Belgrade - Overnight Bus',
        type: 'program',
        genre: 'electronic',
        description: 'Nočni avtobusni prevoz za elektronske evento v Beogradu',
        template: `Elektronski Event Program

Odhod iz Slovenije:
- Maribor (avtobusna postaja) ob 22.00 uri
- Ljubljana (BTC parkirišče) ob 01.00 uri
- Postojna (OMV bencinska črpalka) ob 02.00 uri

Prihod v Beograd okoli 08.00 zjutraj. Dan prosto za spanje v hostlu (ni vključeno) ali raziskovanje mesta.

Event program:
20:00 - Odprtje kluba/festivala
21:00 - Warm-up DJ set
23:00 - Glavni headliner
02:00 - After party set
05:00 - Zaključek

Povratek naslednji dan zvečer (odhod ob 20.00 iz Beograda).

Priporočilo: Rezervirajte hostel vnaprej, prihod je zjutraj. Obvezno napolnite telefon za morebitne urgence.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Hip-Hop Concert Belgrade - Weekend Trip',
        type: 'program',
        genre: 'hip-hop',
        description: 'Vikend izlet v Beograd za hip-hop koncert',
        template: `Hip-Hop Weekend Beograd

DAN 1 - SOBOTA
Odhod z avtobusom:
- Ljubljana (avtobusna postaja) ob 08.00 uri
- Prihod v Beograd ob 14.00 uri

Popoldne prosto. Priporočamo obisk Kalemegdana in Knez Mihailove ulice.

Koncert:
21:00 - Odprtje vrat (Štark Arena)
22:00 - Support izvajalec
23:30 - Glavni nastop
01:00 - Zaključek

DAN 2 - NEDELJA
Prosto za spanje in brunch do 12.00
12:00 - Odhod iz Beograda
18:00 - Prihod v Ljubljano

Napotki: Vzemite srbske dinarje za manjše stroške, kartično plačilo je skoraj povsod možno.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== DUNAJ (AVSTRIJA) ====================
      {
        name: 'Classical Concert Vienna - Comfortable Bus',
        type: 'program',
        genre: 'classical',
        description: 'Udoben avtobusni program za klasične koncerte na Dunaju',
        template: `Klasični Koncert Dunaj

Potovanje z avtobusom:
- Maribor (avtobusna postaja) - odhod ob 10.00
- Ljubljana (avtobusna postaja) - odhod ob 12.00
- Dunaj (центар) - prihod ob 16.30

Popoldne prosto za ogled Dunaja. Priporočamo obisk Stephansplatz in kavarn.

Koncert:
19:30 - Odprtje dvoran Musikverein/Staatsoper
20:00 - Začetek koncerta
22:00 - Zaključek koncerta

Po koncertu kratek sprehod po osvetljenem centru Dunaja.

Povratek:
23:00 - Odhod iz Dunaja
03:00 - Prihod v Ljubljano
05:00 - Prihod v Maribor

Napotki: Koncertna obleka priporočena (ne obvezna). Udobni avtobusni sedeži za daljšo pot.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Indie Rock Vienna - Day Trip Bus',
        type: 'program',
        genre: 'indie',
        description: 'Dnevni avtobusni izlet na Dunaj za indie koncerte',
        template: `Indie Rock Dunaj - Dnevni Izlet

Avtobusne postaje:
- Ljubljana (avtobusna postaja) - 13.00
- Maribor (avtobusna postaja) - 15.00
- Dunaj (Stadthalle) - 18.30

Koncert:
19:00 - Odprtje vrat
20:00 - Opening act
21:30 - Glavna skupina
23:00 - Konec koncerta

Povratek takoj po koncertu:
23:30 - Odhod iz Dunaja
02:30 - Maribor
04:30 - Ljubljana

Dodatno: Merchandise stojnice na voljo od 19.00. Garderoba brezplačna.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== BUDIMPEŠTA (MADŽARSKA) ====================
      {
        name: 'Metal Festival Budapest - Bus Route',
        type: 'program',
        genre: 'metal',
        description: 'Avtobusni prevoz za metal festivale v Budimpešti',
        template: `Metal Festival Budimpešta

Postaje:
- Ljubljana (BTC parkirišče Odiseja) - 10.00
- Maribor (parkirišče Europark) - 12.00
- Murska Sobota (avtobusna postaja) - 13.00
- Budimpešta (festival lokacija) - 16.30

Festival program:
17:00 - Odprtje festivalskih vrat
18:00 - Prvi band na stranskem odru
19:00 - Drugi oder aktiviran
20:00 - Main stage - prvi headliner
22:00 - Main stage - drugi headliner
00:00 - Main stage - zadnji headliner
02:00 - After party v festivalskem šotoru
04:00 - Zaključek

Povratek naslednje jutro ob 10.00 iz Budimpešte. Priporočamo nočitev v bližnjih hostelih ali camping šotorih (festival ponuja camping).

Pomembno: Vzemite si zaščito za ušesa, festivalski sound je glasen! Obvezno hidratacija.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Jazz Night Budapest - Luxury Bus',
        type: 'program',
        genre: 'jazz',
        description: 'Luksuzni avtobusni program za jazz koncerte v Budimpešti',
        template: `Jazz Night Budapest

Potovanje z luksuznim avtobusom:
- Ljubljana (avtobusna postaja) - odhod ob 07.00
- Maribor (avtobusna postaja) - odhod ob 09.00
- Budimpešta (center) - prihod ob 14.00

Dan prosto za obiskovanje Budimpešte. Priporočamo termalne kopeli in Andrássy Avenue.

Jazz klub program:
20:00 - Odprtje kluba (lokacija: Budapest Music Center)
21:00 - Quartet warm-up
22:30 - Glavni jazz sastav
00:30 - Jam session (odprto za vse glasbenike!)
02:00 - Zaključek

Nočitev v Budimpešti (hostel ni vključen).

Povratek naslednji dan:
12.00 - Odhod iz Budimpešte
18.00 - Prihod v Ljubljano

Napotki: Jazz klubi imajo običajno minimum 2 pijač, obleka smart casual.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== MÜNCHEN (NEMČIJA) ====================
      {
        name: 'Electronic Festival Munich - Long Distance Bus',
        type: 'program',
        genre: 'electronic',
        description: 'Dolgolinijski avtobus za elektronske festivale v Münchnu',
        template: `Electronic Festival München

Odhod iz Slovenije (nočna vožnja):
- Ljubljana (avtobusna postaja) - 23.00
- Kranj (avtobusna postaja) - 23.30
- München (Olympiapark) - prihod ob 06.30 zjutraj

Zjutraj prosto za zajtrk in sprostitev. Check-in v hostel od 14.00 (ni vključeno).

Festival program:
14:00 - Festivalsko območje odprto
16:00 - Prvi DJ seti na manjših odrih
19:00 - Main stage aktiviran
21:00 - Headliner #1
23:00 - Headliner #2
01:00 - Headliner #3
03:00 - Closing set
05:00 - Zaključek festivala

Povratek naslednji dan popoldan:
16.00 - Odhod iz Münchna
23.00 - Prihod v Ljubljano

Napotki: Festival ponuja cashless plačilni sistem (napolnite zapestnico vnaprej). Vzemite topla oblačila za nočne ure!`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Rock Arena Munich - Weekend Bus Trip',
        type: 'program',
        genre: 'rock',
        description: 'Vikend avtobusni izlet v München za rock koncerte',
        template: `Rock Weekend München

PETEK
20.00 - Odhod iz Ljubljane (nočna vožnja)
04.00 - Prihod v München, check-in v hostel

SOBOTA
Dan prosto - priporočamo ogled Marienplatz, Englischer Garten
19.00 - Odhod na koncert (Olympiahalle)
20.00 - Odprtje vrat
21.00 - Support band
22.30 - Glavni nastop
00.30 - Konec koncerta
01.30 - Povratek v hostel

NEDELJA
12.00 - Check-out iz hostela
13.00 - Odhod iz Münchna
20.00 - Prihod v Ljubljano

V ceno vključeno: avtobus tam in nazaj, hotelska nočitev (2 noči).
Ni vključeno: vstopnica za koncert, hrana, dodatne aktivnosti.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== MILANO (ITALIJA) ====================
      {
        name: 'Pop Concert Milan - Express Bus',
        type: 'program',
        genre: 'pop',
        description: 'Hitra avtobusna linija za pop koncerte v Milanu',
        template: `Pop Concert Milano

Avtobusne postaje:
- Ljubljana (avtobusna postaja) - 11.00
- Postojna (OMV postaja) - 12.00
- Koper (avtobusna postaja) - 13.30
- Milano (Piazza Duca d'Aosta) - 18.00

Popoldne prosto za večerjo in ogled Duomo di Milano.

Koncert (Forum di Assago):
20:00 - Odprtje vrat
21:00 - Opening act
22:30 - Glavni nastop (superstar performer)
00:30 - Konec koncerta

Transfer do avtobusa vključen (15 min vožnje).

Povratek:
01.30 - Odhod iz Milano
06.00 - Prihod v Ljubljano

Opomba: Vsi potrebni dokumenti za prestop meje! Koncert v angleščini/italijanščini.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Electronic Festival Milan - Direct Bus',
        type: 'program',
        genre: 'electronic',
        description: 'Direktni avtobus za elektronske festivale v Milanu',
        template: `Electronic Festival Milano

Avtobus iz Slovenije:
- Ljubljana (avtobusna postaja) - odhod ob 08.00
- Koper (avtobusna postaja) - odhod ob 10.00
- Milano (center) - prihod ob 14.00

Popoldne prosto za raziskovanje Milana. Fashion district in Navigli priporočamo!

Festival (Ippodromo SNAI):
18:00 - Odprtje festivalskega območja
20:00 - Prvi DJ lineup
22:00 - Main stage headliner #1
00:00 - Main stage headliner #2
02:00 - Closing DJ set
04:00 - After party (ločen prostor)
06:00 - Zaključek

Nočitev v Milanu (hostel/hotel po želji, ni vključeno).

Povratek naslednji dan:
14.00 - Odhod iz Milano (center)
20.00 - Prihod v Ljubljano`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== TRST (ITALIJA) ====================
      {
        name: 'Jazz Night Trieste - Short Bus Trip',
        type: 'program',
        genre: 'jazz',
        description: 'Kratek avtobusni izlet za jazz koncerte v Trstu',
        template: `Jazz Night Trieste

Avtobusni prevoz:
- Ljubljana (avtobusna postaja) - 17.00
- Koper (glavni trg) - 18.30
- Trst (Piazza Unità) - 19.30

Koncert (Teatro Verdi):
20:30 - Odprtje dvoran
21:00 - Začetek jazz koncerta
23:00 - Konec koncerta

Po koncertu možnost kratkega sprehoda po Trstu (molo Audace priporočamo).

Povratek istega večera:
00.00 - Odhod iz Trsta
01.00 - Koper
02.30 - Ljubljana

Napotki: Jazz koncert v elegantnem gledališču, priporočamo smart casual obleko. Garderoba na voljo.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Rock Festival Trieste - Beach Venue',
        type: 'program',
        genre: 'rock',
        description: 'Festival na plaži v Trstu z avtobusnim prevozom',
        template: `Rock on the Beach - Trieste

Odhod iz primorskih mest:
- Koper (avtobusna postaja) - 14.00
- Izola (center) - 14.20
- Piran (Tartinijev trg) - 14.40
- Trst (plaža Barcola) - 15.30

Beach festival program:
16:00 - Odprtje festivala
17:00 - Prvi band na glavnem odru
18:30 - Drugi band
20:00 - Headliner #1
21:30 - Headliner #2
23:00 - Beach party z DJ-em
01:00 - Zaključek

Povratek po festivalski čarobnosti:
01.30 - Odhod iz Trsta
03.30 - Prihod v Koper/Izolo/Piran

Dodatno: Prinesite si brisačo za plažo, sončno kremo in kopalke! Festival je delno na mivki.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== GRAZ (AVSTRIJA) ====================
      {
        name: 'Indie Concert Graz - Short Bus Trip',
        type: 'program',
        genre: 'indie',
        description: 'Kratek avtobusni izlet za indie koncerte v Gradcu',
        template: `Indie Night Graz

Avtobus iz Slovenije:
- Maribor (avtobusna postaja) - odhod ob 16.30
- Graz (center) - prihod ob 18.00

Sprehod do koncertne lokacije (Orpheum) 10 minut peš.

Koncert:
19:00 - Odprtje vrat
20:00 - Support band (lokalni indie act)
21:30 - Glavni nastop
23:00 - Encore
23:30 - Konec koncerta

Po koncertu kratek čas za pijačo v bližnjih lokalih.

Povratek:
00:30 - Odhod iz Gradca
02:00 - Prihod v Maribor

Napotki: Koncert v manjši intimi dvorani, zgodnji prihod priporočen za dobre pozicije. Garderoba 2€.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== LOKALNI KONCERTI (SLOVENIJA) ====================
      {
        name: 'Ljubljana Arena - Multi City Pickup',
        type: 'program',
        genre: 'pop',
        description: 'Zbirni prevozi iz slovenskih mest v Areno Stožice',
        template: `Koncert Arena Stožice, Ljubljana

Avtobusni prevozi iz:
- Maribor (avtobusna postaja) - 16.00
- Celje (avtobusna postaja) - 17.00
- Novo mesto (avtobusna postaja) - 17.30
- Ljubljana Arena Stožice - prihod vseh avtobusov do 19.00

Koncert:
19:30 - Odprtje vrat
20:30 - Opening act
22:00 - Glavni nastop
00:00 - Konec koncerta

Povratek:
00:30 - Odhod avtobusov iz Ljubljane
02:30 - Prihod v Maribor/Celje/Novo mesto

Parking za osebna vozila na voljo (Arena Stožice P1, P2). Javni prevoz: avtobusi 2, 7, 8 do postaje Stožice.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Maribor Festival - Local Event',
        type: 'program',
        genre: 'rock',
        description: 'Lokalni festival v Mariboru z zbirnim prevozom',
        template: `Rock Festival Maribor - Dvorana Tabor

Zbirni prevozi:
- Ljubljana (BTC parkirišče) - 15.00
- Celje (avtobusna postaja) - 16.00
- Maribor (Dvorana Tabor) - prihod do 17.30

Festival program:
18:00 - Odprtje festivalskega območja
19:00 - Prvi local band
20:00 - Drugi regional band
21:30 - Headliner band
23:30 - Encore in zaključek

Po koncertu možnost obiska Lent območja (15 min peš).

Povratek:
00:30 - Odhod iz Maribora
02:30 - Prihod v Ljubljano/Celje

Napotki: Dvorana Tabor je v centru mesta, po koncertu več lokalov odprtih do 02.00.`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== DODATNI DIVERSE PRIMERI ====================
      {
        name: 'Koper Seaside Concert - Coastal Route',
        type: 'program',
        genre: 'electronic',
        description: 'Obalni festival v Kopru z zbirnim prevozom iz notranjosti',
        template: `Electronic Sunset - Koper

Prevozi po primorski obali:
- Ljubljana (avtobusna postaja) - 14.00
- Postojna (OMV črpalka) - 15.00
- Koper (festivalsko območje - waterfront) - 16.30

Festival ob morju:
17:00 - Odprtje sunset festivala
18:00 - Chill DJ seti
20:00 - Glavni DJ lineup
22:00 - Headliner DJ
00:00 - After party DJ
02:00 - Zaključek

Povratek:
02.30 - Odhod iz Kopra
05.00 - Prihod v Ljubljano

Posebnosti: Festival na odprtem ob morju, priporočamo vetrovko za večerne ure. Food trucks na lokaciji.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Kranj Small Venue - Intimate Concert',
        type: 'program',
        genre: 'indie',
        description: 'Intimni koncert v Kranju z lokalnim prevozom',
        template: `Intimate Indie Night - Stara Elektrarna Kranj

Prevoz iz Ljubljane:
- Ljubljana (Slovenska cesta) - 18.00
- Kranj (Stara Elektrarna) - 18.45

Koncert:
19:30 - Odprtje vrat
20:00 - Local support act
21:00 - Glavni indie band (intimno vzdušje)
22:30 - Akustični encore
23:00 - Konec koncerta

Meet & greet z izvajalci po koncertu možen (mali venue perks!).

Povratek:
23.30 - Odhod iz Kranja
00.15 - Prihod v Ljubljano

Posebnosti: Majhen venue (200 ljudi), zgodnji nakup vstopnic priporočen. Garderoba brezplačna, bar z lokalnimi pivi.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Celje Regional Concert - Central Slovenia',
        type: 'program',
        genre: 'pop',
        description: 'Regionalni koncert v Celju z prevozi iz okoliških mest',
        template: `Pop Night Celje - Celjski Dom

Zbirni prevozi:
- Ljubljana (avtobusna postaja) - 17.00
- Maribor (avtobusna postaja) - 17.00
- Celje (Celjski Dom) - prihod do 18.30

Koncert:
19:00 - Odprtje vrat
20:00 - Support pop artist
21:30 - Glavni pop star
23:30 - Konec koncerta

Po koncertu možnost obiska Celjaske mestne kavarne (5 min peš).

Povratek:
00.00 - Odhod iz Celja
01.30 - Prihod v Ljubljano in Maribor (ločeni avtobusi)

Napotki: Celjski Dom je zgodovinska dvorana z odlično akustiko. Parkirišče na voljo (P1 Celjski Dom).`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== MULTI-DAY FESTIVALI ====================
      {
        name: 'Multi-Day Festival Zagreb - Weekend Package',
        type: 'program',
        genre: 'rock',
        description: 'Večdnevni festival v Zagrebu z nastanitvijo',
        template: `INmusic Festival Zagreb - 3 Dni

ČETRTEK
20.00 - Odhod iz Ljubljane
23.00 - Prihod v Zagreb, check-in v hostel (vključeno)

PETEK - Dan 1
14:00 - Festivalska vrata odprta (Jarun Lake)
16:00 - Prvi bendi na stranskih odrih
19:00 - Main stage lineup start
22:00 - Headliner Petek
01:00 - After party na festivalskem kampu
03:00 - Povratek v hostel

SOBOTA - Dan 2
14:00 - Festival dan 2 start
16:00 - Popoldanski lineup
19:00 - Večerni headliners
22:00 - Main headliner Sobota
01:00 - Closing party
03:00 - Povratek v hostel

NEDELJA - Povratek
11.00 - Check-out iz hostela
12.00 - Odhod iz Zagreba
15.00 - Prihod v Ljubljano

V paketu: prevoz, 3 nočitve hostela, festivalska zapestnica za vse tri dni.
Ni vključeno: hrana, pijača na festivalu.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Two-Day Electronic Festival Budapest',
        type: 'program',
        genre: 'electronic',
        description: 'Dvodnevni elektronski festival v Budimpešti',
        template: `Sziget Festival - Electronic Stage (2 dni)

PETEK
08.00 - Odhod iz Ljubljane (avtobus)
14.00 - Prihod v Budimpešto, check-in camping (vključeno)
18.00 - Festival start - Electronic stage fokus
20.00 - Main stage warm-up DJs
23.00 - Headliner DJ set #1
02.00 - After hours stage
06.00 - Sunrise set (ne zamudite!)

SOBOTA
12.00 - Dan 2 start (spanje do poldne priporočeno!)
14.00 - Popoldanski chill stage
18.00 - Electronic stage aktivacija
21.00 - Prime time DJ lineup
00.00 - Headliner DJ set #2
03.00 - Closing ceremony
06.00 - Festival konec

NEDELJA
12.00 - Check-out iz campinga
14.00 - Odhod iz Budimpešte (avtobus)
20.00 - Prihod v Ljubljano

Paket vključuje: avtobus tam/nazaj, camping 2 noči, festivalsko zapestnico. Prinesite šotor!`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== SPECIAL VENUE TYPES ====================
      {
        name: 'Castle Concert Ljubljana - Unique Venue',
        type: 'program',
        genre: 'classical',
        description: 'Koncert v Ljubljanskem gradu, unikaten ambient',
        template: `Klassični Koncert - Ljubljanski Grad

Zbirni prevozi iz slovenskih mest:
- Maribor - 16.00
- Celje - 17.00
- Novo mesto - 17.30
- Ljubljana (Krekov trg spodaj pri gradu) - 18.30

Vzpon na grad:
18:30 - Zbor udeležencev Krekov trg
18:45 - Vzpon z vzpenjačo (vključeno) ali peš (15 min)
19:00 - Prihod na grad, dobrodošla pijača

Koncert:
19:30 - Pozdravni nagovor
20:00 - Klassični koncert v dvorani gradu
21:30 - Konec koncerta
21:30-22:30 - Prosto za ogled osvetljenega gradu in Ljubljane

Povratek:
22:30 - Spust z vzpenjačo
23:00 - Odhod avtobusov iz Ljubljane
01:00 - Prihod v Maribor/Celje/Novo mesto

Posebnosti: Koncert v zgodovinski dvorani 16. stoletja. Elegantna obleka priporočena.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Open Air Summer Concert - Outdoor Festival',
        type: 'program',
        genre: 'pop',
        description: 'Poletni koncert na prostem z dodatnimi aktivnostmi',
        template: `Summer Jam - Open Air Festival Štanjel

Program celodnevnega dogodka:

Odhod iz mest:
- Ljubljana - 10.00
- Koper - 11.00
- Štanjel (festival area) - 12.00

Dnevni program:
12:00 - Festivalsko območje odprto
12:00-17:00 - Food trucks, delavnice, otroški program
14:00 - Acoustic stage začetek
16:00 - Side stage aktiviran

Glavni večerni program:
18:00 - Sunset session DJ
19:30 - Support band
21:00 - Headliner #1
22:30 - Headliner #2
00:00 - After party DJ set
02:00 - Zaključek festivala

Povratek:
02:30 - Odhod iz Štanjela
04:00 - Prihod v Ljubljano/Koper

Posebnosti: Festival na travniku s pogledom na Kras. Prinesite odejo za sedenje, sončno kremo, klobuk. Piknik košara dobrodošla!`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== SPECIAL ROUTES ====================
      {
        name: 'Folk Concert Vienna - Group Bus',
        type: 'program',
        genre: 'folk',
        description: 'Skupinski avtobusni prevoz za folk koncerte na Dunaju',
        template: `Folk Concert Dunaj - Skupinski Prevoz

Način prevoza: Udoben turistični avtobus

Zborna mesta:
- Ljubljana (avtobusna postaja) - 13.00
- Maribor (avtobusna postaja) - 15.00
- Dunaj (center) - prihod do 19.00

Popoldne prosto za ogled Dunaja, skupni večerni sprehod skozi staro mestno jedro.

Koncert (Volkstheater):
20:00 - Odprtje vrat
21:00 - Tradicionalni folk ensemble
22:30 - Glavni folk band
00:00 - Konec koncerta

Povratek:
00:30 - Odhod iz Dunaja
03:30 - Prihod v Maribor
05:30 - Prihod v Ljubljano

Prednosti: Udoben avtobus, socialno druženje, avtentična folk izkušnja.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Night Bus Concert Berlin - Long Distance',
        type: 'program',
        genre: 'electronic',
        description: 'Nočni avtobus za oddaljene koncerte (premium izkušnja)',
        template: `Nočni Avtobus Berlin - Electronic Festival

ČETRTEK večer
20.00 - Odhod iz Ljubljane (nočni luksuzni avtobus)
21.30 - Kratek postanek v Mariboru
Spanje v avtobusu (ležeči sedeži vključeni)

PETEK zjutraj  
08.00 - Prihod v Berlin (Alexanderplatz)
09.00 - Check-in v hostel (early check-in dogovorjen)
10.00-18.00 - Prosto za raziskovanje Berlina

Festival (Berghain / Watergate):
23:00 - Začetek festivala (clubs opened)
01:00 - Headliner DJ #1
03:00 - Headliner DJ #2
05:00 - Sunrise set
07:00 - After hour
10:00 - Festival uradno konča (lahko greste prej)

SOBOTA
12.00 - Brunch v hostelu
14.00-20.00 - Prosto za Berlin (Kreuzberg, East Side Gallery)
21.00 - Check-out iz hostela

Povratek nočni avtobus:
22.00 - Odhod iz Berlina

NEDELJA
10.00 - Prihod v Ljubljano

Premium paket: nočni avtobus tam/nazaj z ležalnimi sedeži, 2 nočitvi hostela, breakfast.
Berlin je daleč, ampak vreden!`,
        isActive: true,
        usageCount: 0,
      },

      // ==================== SLOVENSKE DESTINACIJE - RAZLIČNI ŽANRI ====================
      {
        name: 'Novo Mesto Regional Concert - Local Talent',
        type: 'program',
        genre: 'rock',
        description: 'Regionalni koncert z lokalnimi bendi v Novem mestu',
        template: `Rock Night Novo mesto - Kulturni Center

Prevozi:
- Ljubljana (avtobusna postaja) - 17.30
- Novo mesto (Kulturni center) - 18.30

Koncert:
19:00 - Odprtje vrat
19:30 - Lokalni support band #1 (Dolenjska)
20:30 - Lokalni support band #2 (Ljubljana)
22:00 - Main act (nacionalno znani)
23:30 - Encore
00:00 - Konec koncerta

Po koncertu možnost obiska lokalnih pubov (center Novega mesta 10 min peš).

Povratek:
00:30 - Odhod iz Novega mesta
01:30 - Prihod v Ljubljano

Posebnosti: Manjša dvorana (300 ljudi), intimno vzdušje. Podpora lokalnim talentom! Vstopnica vključuje 1 pijačo.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Piran Coastal Jazz - Sunset Concert',
        type: 'program',
        genre: 'jazz',
        description: 'Jazz ob sončnem zahodu v Piranu',
        template: `Jazz Sunset Piran - Tartinijev trg

Prevozi po obali:
- Koper (avtobusna postaja) - 18.00
- Izola (center) - 18.20
- Piran (Tartinijev trg) - 18.45

Program:
19:00 - Dobrodošla aperitivo na trgu
20:00 - Jazz koncert na odprtem (Tartinijev trg)
21:30 - Sončni zahod jazz set (magičen moment!)
22:30 - Konec koncerta
22:30-23:30 - Prosto za sprehod po starem mestnem jedru Pirana

Povratek:
23:30 - Odhod iz Pirana
00:30 - Prihod v Koper/Izolo

Posebnosti: Koncert na prostem na enem najlepših trgov v Sloveniji. Prinesite lahko svoje blazine za sedenje. V primeru dežja alternativna lokacija: Minoritski samostan.`,
        isActive: true,
        usageCount: 0,
      },
      {
        name: 'Bled Castle Classical - Premium Experience',
        type: 'program',
        genre: 'classical',
        description: 'Premium klassični koncert v Blejskem gradu',
        template: `Klassika na Bledu - Blejski Grad

VIP prevoz:
- Ljubljana (Hotel Union pickup) - 16.00
- Bled (Blejski grad parkirišče) - 17.00

Program:
17:00 - Prihod, welcome drink s pogledom na jezero
18:00 - Vodeni ogled gradu
19:00 - Gourmet večerja v grajski restavraciji (3-hodni meni)
21:00 - Klassični komorni koncert (grajska dvorana)
22:30 - Konec koncerta
22:30-23:00 - Digestif in ogled osvetljenega Bleda

Povratek:
23:00 - Odhod iz Bleda
00:00 - Prihod v Ljubljano

Premium paket vključuje: VIP transport, gourmet večerjo, koncert, vodeni ogled gradu.
Dress code: Formal / cocktail attire.

Posebnosti: Ekskluzivna izkušnja za ljubitelje klassične glasbe in kulinarike. Omejena kapaciteta (50 oseb).`,
        isActive: true,
        usageCount: 0,
      },
    ];

    await LLMBlueprint.insertMany(programBlueprints);
    console.log('✅ 30 concert program blueprints created for RAG training');

    // ========================================
    // 14. USTVARI 30 ORDERJEV (RAZLIČNI STATUSI)
    // ========================================
    console.log('🛒 Creating 30 orders...');
    const Order = mongoose.model('Order');
    const orders = [];

    // Status distribution: 10 paid, 10 pending, 5 cancelled, 3 expired, 2 failed
    const orderStatuses = [
      ...Array(10).fill('paid'),
      ...Array(10).fill('pending'),
      ...Array(5).fill('cancelled'),
      ...Array(3).fill('expired'),
      ...Array(2).fill('failed'),
    ];

    for (let i = 0; i < 30; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const randomConcert = createdConcerts[Math.floor(Math.random() * createdConcerts.length)];
      const status = orderStatuses[i];

      // Izberi random ticket type iz koncerta
      const ticketTypes = randomConcert.ticketTypes || [];
      if (ticketTypes.length === 0) continue;
      const randomTicketType = ticketTypes[Math.floor(Math.random() * ticketTypes.length)];

      // 30% možnost za prevoz
      let transportOptionId = null;
      let transportUnitAmount = 0;
      if (Math.random() > 0.7 && randomConcert.transportOptions?.length > 0) {
        const randomTransport =
          randomConcert.transportOptions[
            Math.floor(Math.random() * randomConcert.transportOptions.length)
          ];
        transportOptionId = randomTransport._id;
        transportUnitAmount = Math.round(Number(randomTransport.price) * 100); // v cente
      }

      const quantity = Math.floor(Math.random() * 3) + 1; // 1-3
      const unitAmount = Math.round(Number(randomTicketType.price) * 100); // v cente
      const createdDate = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000); // zadnjih 30 dni

      const order = {
        user: randomUser._id,
        concert: randomConcert._id,
        ticketTypeId: randomTicketType._id,
        transportOptionId,
        transportUnitAmount,
        quantity,
        unitAmount,
        currency: 'eur',
        status,
        stripeSessionId: `cs_test_${Math.random().toString(36).substring(7)}`,
        holdApplied: status === 'pending',
        expiresAt: status === 'pending' ? new Date(Date.now() + 30 * 60 * 1000) : null,
        createdAt: createdDate,
        updatedAt: createdDate,
      };

      // Če je paid, dodaj paidAt in stripePaymentIntentId
      if (status === 'paid') {
        order.paidAt = new Date(createdDate.getTime() + 5 * 60 * 1000); // 5 min po created
        order.stripePaymentIntentId = `pi_${Math.random().toString(36).substring(7)}`;
        order.holdApplied = false;
      }

      // Če je expired ali cancelled, holdApplied = false
      if (status === 'expired' || status === 'cancelled' || status === 'failed') {
        order.holdApplied = false;
      }

      orders.push(order);
    }

    await Order.insertMany(orders);
    console.log('✅ 30 orders created');

    // ========================================
    // FINAL RESPONSE
    // ========================================
    console.log('✅ HARD-CODED seed data imported successfully');

    res.status(201).json({
      success: true,
      message: 'Hard-coded seed data imported successfully.',
      counts: {
        admin: 1,
        users: 30,
        artists: 30,
        concerts: 30,
        tickets: 100,
        messages: 150,
        contacts: 300,
        analytics: analyticsRecords.length,
        blueprints: 2,
        orders: 30,
      },
    });
  } catch (err) {
    console.error('❌ Hard-coded seed import error:', err);
    res.status(500).json({
      success: false,
      message: 'Hard-coded seed import failed',
      error: err.message,
    });
  }
};

export default {
  importHardcodedData,
};
