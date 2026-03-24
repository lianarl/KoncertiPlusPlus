/**
 * @file Caching Service
 * @description In-memory cache za AI generiranje (zmanjšanje stroškov)
 * @requires node-cache
 */

import NodeCache from 'node-cache';
import crypto from 'crypto';

// Cache instance z različnimi TTL za description in program
const descriptionCache = new NodeCache({ stdTTL: 3600 }); // 1 ura
const programCache = new NodeCache({ stdTTL: 86400 }); // 24 ur

/**
 * Generira cache ključ iz podatkov
 * @param {Object} data - Podatki za hashing
 * @returns {string} MD5 hash ključ
 */
function generateCacheKey(data) {
  const jsonString = JSON.stringify(data);
  return crypto.createHash('md5').update(jsonString).digest('hex');
}

/**
 * Preveri ali obstaja cached description
 * @param {Object} concertData - Podatki koncerta
 * @returns {string|null} Cached opis ali null
 */
export function getCachedDescription(concertData) {
  const key = generateCacheKey({
    title: concertData.title,
    artists: concertData.artists.sort(), // Sort za konsistentnost
    genre: concertData.genre,
    venue: concertData.venue,
  });

  const cached = descriptionCache.get(key);
  if (cached) {
    console.log('Cache HIT: Description found in cache');
    return cached;
  }

  console.log('Cache MISS: Generating new description');
  return null;
}

/**
 * Shrani description v cache
 * @param {Object} concertData - Podatki koncerta
 * @param {string} description - Generiran opis
 */
export function setCachedDescription(concertData, description) {
  const key = generateCacheKey({
    title: concertData.title,
    artists: concertData.artists.sort(),
    genre: concertData.genre,
    venue: concertData.venue,
  });

  descriptionCache.set(key, description);
  console.log('Cached description (TTL: 1h)');
}

/**
 * Preveri ali obstaja cached program
 * @param {Object} concertData - Podatki koncerta
 * @returns {string|null} Cached program ali null
 */
export function getCachedProgram(concertData) {
  const key = generateCacheKey({
    genre: concertData.genre,
    venue: concertData.venue,
    transportOptions: concertData.transportOptions.sort(),
  });

  const cached = programCache.get(key);
  if (cached) {
    console.log('Cache HIT: Program found in cache');
    return cached;
  }

  console.log('Cache MISS: Generating new program');
  return null;
}

/**
 * Shrani program v cache
 * @param {Object} concertData - Podatki koncerta
 * @param {string} program - Generiran program
 */
export function setCachedProgram(concertData, program) {
  const key = generateCacheKey({
    genre: concertData.genre,
    venue: concertData.venue,
    transportOptions: concertData.transportOptions.sort(),
  });

  programCache.set(key, program);
  console.log('Cached program (TTL: 24h)');
}

/**
 * Počisti ves cache
 */
export function clearCache() {
  descriptionCache.flushAll();
  programCache.flushAll();
  console.log('Cache cleared');
}

/**
 * Pridobi cache statistiko
 * @returns {Object} Statistika
 */
export function getCacheStats() {
  return {
    descriptions: {
      keys: descriptionCache.keys().length,
      hits: descriptionCache.getStats().hits,
      misses: descriptionCache.getStats().misses,
    },
    programs: {
      keys: programCache.keys().length,
      hits: programCache.getStats().hits,
      misses: programCache.getStats().misses,
    },
  };
}
