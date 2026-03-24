// services/spotifyService.js
import axios from 'axios';
import User from '../models/users.js';

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const SPOTIFY_REDIRECT_URI =
  process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:4200/spotify/callback';

/**
 * Generira Spotify OAuth URL za avtorizacijo
 */
export const getSpotifyAuthUrl = (userId) => {
  const scopes = [
    'user-read-private',
    'user-read-email',
    'user-top-read', // Za top artists in tracks
    'user-follow-read', // Za followed artists - POMEMBNO!
    'user-library-read',
  ].join(' ');

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    scope: scopes,
    state: userId, // Za povezavo uporabnika
    show_dialog: 'true',
  });

  return `https://accounts.spotify.com/authorize?${params.toString()}`;
};

/**
 * Zamenja authorization code za access token
 */
export const exchangeCodeForToken = async (code) => {
  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization:
            'Basic ' +
            Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
        },
      },
    );

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
    };
  } catch (error) {
    console.error('Error exchanging code for token:', error.response?.data || error);
    throw new Error('Failed to authenticate with Spotify');
  }
};

/**
 * Pridobi Spotify profil uporabnika
 */
export const getSpotifyProfile = async (accessToken) => {
  try {
    const response = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    return {
      spotifyId: response.data.id,
      displayName: response.data.display_name,
      email: response.data.email,
      country: response.data.country,
      profileImage: response.data.images?.[0]?.url,
    };
  } catch (error) {
    console.error('Error fetching Spotify profile:', error);
    throw new Error('Failed to fetch Spotify profile');
  }
};

/**
 * Pridobi top artists uporabnika
 */
export const getUserTopArtists = async (accessToken, limit = 20) => {
  try {
    const response = await axios.get('https://api.spotify.com/v1/me/top/artists', {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: {
        limit: limit,
        time_range: 'medium_term', // medium_term = ~6 mesecev
      },
    });

    return response.data.items.map((artist) => ({
      spotifyId: artist.id,
      name: artist.name,
      genres: artist.genres,
      popularity: artist.popularity,
      image: artist.images?.[0]?.url,
    }));
  } catch (error) {
    console.error('Error fetching top artists:', error);
    throw new Error('Failed to fetch top artists');
  }
};

/**
 * Pridobi followed artists uporabnika (tiste ki jih uporabnik explicitno followaj)
 */
export const getFollowedArtists = async (accessToken, limit = 50) => {
  try {
    const allArtists = [];
    let after = null;
    let hasMore = true;

    // Spotify vrne max 50 na request, zato rabimo pagination
    while (hasMore && allArtists.length < limit) {
      const response = await axios.get('https://api.spotify.com/v1/me/following', {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          type: 'artist',
          limit: Math.min(50, limit - allArtists.length),
          ...(after && { after }),
        },
      });

      const artists = response.data.artists.items.map((artist) => ({
        spotifyId: artist.id,
        name: artist.name,
        genres: artist.genres,
        popularity: artist.popularity,
        image: artist.images?.[0]?.url,
      }));

      allArtists.push(...artists);

      // Check če je še več
      const cursors = response.data.artists.cursors;
      if (cursors && cursors.after && allArtists.length < limit) {
        after = cursors.after;
      } else {
        hasMore = false;
      }
    }

    console.log(`Fetched ${allArtists.length} followed artists from Spotify`);
    return allArtists;
  } catch (error) {
    console.error('Error fetching followed artists:', error);
    throw new Error('Failed to fetch followed artists');
  }
};

/**
 * Refresh Spotify access token
 */
export const refreshSpotifyToken = async (refreshToken) => {
  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization:
            'Basic ' +
            Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
        },
      },
    );

    return {
      accessToken: response.data.access_token,
      expiresIn: response.data.expires_in,
    };
  } catch (error) {
    console.error('Error refreshing token:', error);
    throw new Error('Failed to refresh Spotify token');
  }
};

/**
 * Preveri ali je token še veljaven in ga po potrebi osveži
 */
export const ensureValidToken = async (user) => {
  const now = Date.now();
  const tokenExpiry = user.spotifyIntegration?.tokenExpiry;

  // Če token poteče v manj kot 5 min, ga osveži
  if (tokenExpiry && now >= tokenExpiry - 5 * 60 * 1000) {
    console.log('Refreshing Spotify token...');
    const { accessToken, expiresIn } = await refreshSpotifyToken(
      user.spotifyIntegration.refreshToken,
    );

    user.spotifyIntegration.accessToken = accessToken;
    user.spotifyIntegration.tokenExpiry = now + expiresIn * 1000;
    await user.save();

    return accessToken;
  }

  return user.spotifyIntegration.accessToken;
};
