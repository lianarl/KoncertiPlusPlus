import Analytics from '../models/analytics.js';

const getCumulativeAnalytics = async () => {
  let analyticsData = await Analytics.findOne({ timeframe: 'cumulative' });

  if (!analyticsData) {
    analyticsData = await Analytics.create({ timeframe: 'cumulative' });
  }

  return analyticsData;
};

const incrementField = async (field, amount = 1) => {
  let analyticsData = await getCumulativeAnalytics();
  const update = { $inc: {} };
  update.$inc[field] = amount;
  await analyticsData.updateOne(update);
};

const editTopConcertArray = async (concertId, amount = 1) => {
  const analyticsData = await getCumulativeAnalytics();
  if (!analyticsData.topConcerts) {
    analyticsData.topConcerts = [];
  }
  const existingEntry = analyticsData.topConcerts.find(
    (entry) => entry.concert.toString() === concertId.toString(),
  );
  if (!existingEntry) {
    analyticsData.topConcerts.push({ concert: concertId, ticketsSold: amount });
  } else {
    existingEntry.ticketsSold += amount;
  }

  await analyticsData.save();
};

const editTopArtistArray = async (artistId, followers = 0) => {
  const analyticsData = await getCumulativeAnalytics();
  if (!analyticsData.topArtists) {
    analyticsData.topArtists = [];
  }
  const existingEntry = analyticsData.topArtists.find(
    (entry) => entry.artist.toString() === artistId.toString(),
  );
  if (!existingEntry) {
    analyticsData.topArtists.push({ artist: artistId, followers: followers });
  } else {
    existingEntry.followers += followers;
  }

  await analyticsData.save();
};

export default {
  getCumulativeAnalytics,
  incrementField,
  editTopConcertArray,
  editTopArtistArray,
};
