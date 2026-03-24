import Analytics from '../models/analytics.js';
import User from '../models/users.js';
import Concert from '../models/concerts.js';
import Artist from '../models/artists.js';
import Ticket from '../models/tickets.js';
import analyticsService from './analytics.js';

/**
 * Kreira nov mesečni analytics zapis
 * Klice se lahko ročno ali preko cron job-a (npr. vsak 1. dan v mesecu)
 */
const createMonthlyAnalytics = async () => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);

    // Preveri če že obstaja analytics za ta mesec
    const existing = await Analytics.findOne({
      timeframe: 'monthly',
      date: { $gte: startOfMonth, $lt: endOfMonth },
    });

    if (existing) {
      console.log('Monthly analytics for this month already exists');
      return existing;
    }

    // Izračunaj statistiko za ta mesec
    const activeUsers = await User.countDocuments({
      status: 'active',
      updatedAt: { $gte: startOfMonth, $lt: endOfMonth },
    });

    const activeConcerts = await Concert.countDocuments({
      status: 'active',
      date: { $gte: startOfMonth, $lt: endOfMonth },
    });

    // Prodane vstopnice v tem mesecu
    const ticketsThisMonth = await Ticket.find({
      'paymentDetails.purchaseDate': { $gte: startOfMonth, $lt: endOfMonth },
      'paymentDetails.paymentStatus': 'completed',
    });

    const ticketsSold = ticketsThisMonth.reduce((sum, ticket) => sum + ticket.quantity, 0);
    const revenue = ticketsThisMonth.reduce((sum, ticket) => sum + ticket.totalPrice, 0);

    // Kreiraj nov analytics zapis
    const monthlyAnalytics = await Analytics.create({
      date: startOfMonth,
      totalUsers: 0, // Za monthly ne hranimo cumulative podatkov
      activeUsers: activeUsers,
      totalConcerts: 0,
      activeConcerts: activeConcerts,
      totalArtists: 0,
      ticketsSold: ticketsSold,
      revenue: revenue,
      timeframe: 'monthly',
      topConcerts: [],
      topArtists: [],
    });

    console.log(`✅ Monthly analytics created for ${startOfMonth.toISOString()}`);
    return monthlyAnalytics;
  } catch (error) {
    console.error('Error creating monthly analytics:', error);
    throw error;
  }
};

/**
 * Posodobi cumulative analytics z novimi podatki
 * Klice se ob vsakem pomembnem eventu (nakup vstopnice, nov user, itd.)
 */
const updateCumulativeAnalytics = async () => {
  try {
    let cumulativeAnalytics = await Analytics.findOne({ timeframe: 'cumulative' });

    if (!cumulativeAnalytics) {
      cumulativeAnalytics = await Analytics.create({ timeframe: 'cumulative' });
    }

    // Preštej realne podatke
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const totalConcerts = await Concert.countDocuments();
    const activeConcerts = await Concert.countDocuments({ status: 'active' });
    const totalArtists = await Artist.countDocuments();

    // Vse completed tickets
    const allTickets = await Ticket.find({
      'paymentDetails.paymentStatus': 'completed',
    });

    const ticketsSold = allTickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
    const revenue = allTickets.reduce((sum, ticket) => sum + ticket.totalPrice, 0);

    // Posodobi dokument
    cumulativeAnalytics.totalUsers = totalUsers;
    cumulativeAnalytics.activeUsers = activeUsers;
    cumulativeAnalytics.totalConcerts = totalConcerts;
    cumulativeAnalytics.activeConcerts = activeConcerts;
    cumulativeAnalytics.totalArtists = totalArtists;
    cumulativeAnalytics.ticketsSold = ticketsSold;
    cumulativeAnalytics.revenue = revenue;
    cumulativeAnalytics.date = new Date();

    await cumulativeAnalytics.save();

    console.log('✅ Cumulative analytics updated');
    return cumulativeAnalytics;
  } catch (error) {
    console.error('Error updating cumulative analytics:', error);
    throw error;
  }
};

// ==================== TRIGGER FUNKCIJE ====================

/**
 * Trigger: Nov user se registrira
 * Kliči v authController.register()
 */
const onUserRegistered = async () => {
  try {
    await analyticsService.incrementField('totalUsers', 1);
    await analyticsService.incrementField('activeUsers', 1);
    console.log('📊 Analytics: User registered');
  } catch (error) {
    console.error('Error in onUserRegistered:', error);
  }
};

/**
 * Trigger: User spremeni status (blocked/active)
 * Kliči v users controller ko se spremeni status
 */
const onUserStatusChanged = async (oldStatus, newStatus) => {
  try {
    if (oldStatus === 'active' && newStatus === 'blocked') {
      await analyticsService.incrementField('activeUsers', -1);
    } else if (oldStatus === 'blocked' && newStatus === 'active') {
      await analyticsService.incrementField('activeUsers', 1);
    }
    console.log(`📊 Analytics: User status changed ${oldStatus} -> ${newStatus}`);
  } catch (error) {
    console.error('Error in onUserStatusChanged:', error);
  }
};

/**
 * Trigger: Nov koncert kreiran
 * Kliči v concerts controller ko admin kreira koncert
 */
const onConcertCreated = async (concertStatus = 'active') => {
  try {
    await analyticsService.incrementField('totalConcerts', 1);
    if (concertStatus === 'active') {
      await analyticsService.incrementField('activeConcerts', 1);
    }
    console.log('📊 Analytics: Concert created');
  } catch (error) {
    console.error('Error in onConcertCreated:', error);
  }
};

/**
 * Trigger: Koncert status spremenjen
 * Kliči v concerts controller ko se spremeni status (active/cancelled/sold-out)
 */
const onConcertStatusChanged = async (oldStatus, newStatus) => {
  try {
    if (oldStatus === 'active' && newStatus !== 'active') {
      await analyticsService.incrementField('activeConcerts', -1);
    } else if (oldStatus !== 'active' && newStatus === 'active') {
      await analyticsService.incrementField('activeConcerts', 1);
    }
    console.log(`📊 Analytics: Concert status changed ${oldStatus} -> ${newStatus}`);
  } catch (error) {
    console.error('Error in onConcertStatusChanged:', error);
  }
};

/**
 * Trigger: User klikne na koncert (viewCount++)
 * Kliči v concerts controller pri GET /api/concerts/:id
 */
const onConcertViewed = async (concertId) => {
  try {
    await Concert.findByIdAndUpdate(concertId, { $inc: { viewCount: 1 } });
    console.log(`📊 Analytics: Concert ${concertId} viewed (viewCount++)}`);
  } catch (error) {
    console.error('Error in onConcertViewed:', error);
  }
};

/**
 * Trigger: Nov artist kreiran
 * Kliči v artists controller ko admin kreira artista
 */
const onArtistCreated = async () => {
  try {
    await analyticsService.incrementField('totalArtists', 1);
    console.log('📊 Analytics: Artist created');
  } catch (error) {
    console.error('Error in onArtistCreated:', error);
  }
};

/**
 * Trigger: User followaj artista
 * Kliči v users controller pri POST /api/users/me/artists/:artistId
 */
const onArtistFollowed = async (artistId) => {
  try {
    // Posodobi followerCount v Artist modelu
    await Artist.findByIdAndUpdate(artistId, { $inc: { followerCount: 1 } });

    // Posodobi topArtists v analytics
    await analyticsService.editTopArtistArray(artistId, 1);

    console.log(`📊 Analytics: Artist ${artistId} followed`);
  } catch (error) {
    console.error('Error in onArtistFollowed:', error);
  }
};

/**
 * Trigger: User unfollowaj artista
 * Kliči v users controller pri DELETE /api/users/me/artists/:artistId
 */
const onArtistUnfollowed = async (artistId) => {
  try {
    // Posodobi followerCount v Artist modelu
    await Artist.findByIdAndUpdate(artistId, { $inc: { followerCount: -1 } });

    // Posodobi topArtists v analytics (zmanjšaj za 1)
    await analyticsService.editTopArtistArray(artistId, -1);

    console.log(`📊 Analytics: Artist ${artistId} unfollowed`);
  } catch (error) {
    console.error('Error in onArtistUnfollowed:', error);
  }
};

/**
 * Trigger: Vstopnica kupljena (payment completed)
 * Kliči v tickets controller po uspešnem Stripe payment-u
 */
const onTicketPurchased = async (ticketId) => {
  try {
    const ticket = await Ticket.findById(ticketId).populate('concert');
    if (!ticket || ticket.paymentDetails.paymentStatus !== 'completed') {
      return;
    }

    // Posodobi cumulative analytics
    await analyticsService.incrementField('ticketsSold', ticket.quantity);
    await analyticsService.incrementField('revenue', ticket.totalPrice);

    // Posodobi concert ticketsSold in topConcerts
    await Concert.findByIdAndUpdate(ticket.concert._id, {
      $inc: { concertTicketsSold: ticket.quantity },
    });

    await analyticsService.editTopConcertArray(ticket.concert._id, ticket.quantity);

    console.log(
      `📊 Analytics: Ticket purchased - ${ticket.quantity}x for concert ${ticket.concert._id}`,
    );
  } catch (error) {
    console.error('Error in onTicketPurchased:', error);
  }
};

/**
 * Trigger: Refund vstopnice
 * Kliči v tickets controller pri refund-u
 */
const onTicketRefunded = async (ticketId) => {
  try {
    const ticket = await Ticket.findById(ticketId).populate('concert');
    if (!ticket) return;

    // Zmanjšaj analytics
    await analyticsService.incrementField('ticketsSold', -ticket.quantity);
    await analyticsService.incrementField('revenue', -ticket.totalPrice);

    // Posodobi concert ticketsSold
    await Concert.findByIdAndUpdate(ticket.concert._id, {
      $inc: { concertTicketsSold: -ticket.quantity },
    });

    await analyticsService.editTopConcertArray(ticket.concert._id, -ticket.quantity);

    console.log(
      `📊 Analytics: Ticket refunded - ${ticket.quantity}x for concert ${ticket.concert._id}`,
    );
  } catch (error) {
    console.error('Error in onTicketRefunded:', error);
  }
};

/**
 * Trigger: User dodal koncert v favorite
 * Kliči v concerts controller pri POST /api/concerts/:id/favorite
 */
const onConcertFavorited = async (concertId) => {
  try {
    // Concert model že ima favoritedBy array, samo increment count če rabiš
    console.log(`📊 Analytics: Concert ${concertId} favorited`);
  } catch (error) {
    console.error('Error in onConcertFavorited:', error);
  }
};

/**
 * Helper: Polni rebuild cumulative analytics iz ničle
 * Uporabno po seed-u ali če so podatki pokvarjeni
 */
const rebuildCumulativeAnalytics = async () => {
  try {
    console.log('🔄 Rebuilding cumulative analytics from scratch...');

    // Izbriši stari cumulative
    await Analytics.deleteOne({ timeframe: 'cumulative' });

    // Ustvari novega z realnimi podatki
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const totalConcerts = await Concert.countDocuments();
    const activeConcerts = await Concert.countDocuments({ status: 'active' });
    const totalArtists = await Artist.countDocuments();

    const allTickets = await Ticket.find({ 'paymentDetails.paymentStatus': 'completed' });
    const ticketsSold = allTickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
    const revenue = allTickets.reduce((sum, ticket) => sum + ticket.totalPrice, 0);

    // Top concerts iz Concert.concertTicketsSold
    const topConcertsRaw = await Concert.find({ concertTicketsSold: { $gt: 0 } })
      .sort({ concertTicketsSold: -1 })
      .limit(10)
      .select('_id concertTicketsSold');

    const topConcerts = topConcertsRaw.map((c) => ({
      concert: c._id,
      ticketsSold: c.concertTicketsSold,
    }));

    // Top artists iz Artist.followerCount
    const topArtistsRaw = await Artist.find({ followerCount: { $gt: 0 } })
      .sort({ followerCount: -1 })
      .limit(10)
      .select('_id followerCount');

    const topArtists = topArtistsRaw.map((a) => ({
      artist: a._id,
      followers: a.followerCount,
    }));

    const newAnalytics = await Analytics.create({
      date: new Date(),
      totalUsers,
      activeUsers,
      totalConcerts,
      activeConcerts,
      totalArtists,
      ticketsSold,
      revenue,
      timeframe: 'cumulative',
      topConcerts,
      topArtists,
    });

    console.log('✅ Cumulative analytics rebuilt successfully');
    return newAnalytics;
  } catch (error) {
    console.error('Error rebuilding cumulative analytics:', error);
    throw error;
  }
};

export default {
  // Scheduled functions
  createMonthlyAnalytics,
  updateCumulativeAnalytics,
  rebuildCumulativeAnalytics,

  // Event triggers
  onUserRegistered,
  onUserStatusChanged,
  onConcertCreated,
  onConcertStatusChanged,
  onConcertViewed,
  onArtistCreated,
  onArtistFollowed,
  onArtistUnfollowed,
  onTicketPurchased,
  onTicketRefunded,
  onConcertFavorited,
};
