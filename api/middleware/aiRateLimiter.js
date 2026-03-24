/**
 * @file Rate Limiting Middleware
 * @description Nadzor nad uporabljenimi AI requestmi (anti-abuse, cost control)
 */

import NodeCache from 'node-cache';

// Rate limit storage - TTL 60 sekund (rolling window)
const rateLimitStore = new NodeCache({ stdTTL: 60, checkperiod: 10 });

// Konfiguracija limitov
const LIMITS = {
  AI_REQUESTS_PER_MINUTE: 5, // Max 5 AI requestov na minuto per user
  AI_REQUESTS_PER_HOUR: 20, // Max 20 AI requestov na uro per user
};

/**
 * Rate limiting middleware za AI generiranje
 * @param {string} type - 'description' ali 'program'
 */
export function aiRateLimiter(type) {
  return (req, res, next) => {
    // Pridobi user ID iz JWT
    const userId = req.user?.id || 'anonymous';

    // Ključi za different time windows
    const minuteKey = `ai_${type}_${userId}_minute`;
    const hourKey = `ai_${type}_${userId}_hour`;

    // Preveri minute limit
    const minuteCount = rateLimitStore.get(minuteKey) || 0;
    if (minuteCount >= LIMITS.AI_REQUESTS_PER_MINUTE) {
      console.warn(`Rate limit: User ${userId} exceeded AI ${type} minute limit`);
      return res.status(429).json({
        success: false,
        message: `Preveč zahtev. Poskusite ponovno čez minuto. (Max ${LIMITS.AI_REQUESTS_PER_MINUTE} zahtev/minuto)`,
      });
    }

    // Preveri hour limit
    const hourCount = rateLimitStore.get(hourKey) || 0;
    if (hourCount >= LIMITS.AI_REQUESTS_PER_HOUR) {
      console.warn(`Rate limit: User ${userId} exceeded AI ${type} hour limit`);
      return res.status(429).json({
        success: false,
        message: `Preveč zahtev. Poskusite ponovno čez uro. (Max ${LIMITS.AI_REQUESTS_PER_HOUR} zahtev/uro)`,
      });
    }

    // Inkrementaj števce
    rateLimitStore.set(minuteKey, minuteCount + 1, 60); // 60 sec TTL
    rateLimitStore.set(hourKey, hourCount + 1, 3600); // 1 hour TTL

    console.log(
      `Rate limit OK: User ${userId} - ${type} (${minuteCount + 1}/${LIMITS.AI_REQUESTS_PER_MINUTE} per min, ${hourCount + 1}/${LIMITS.AI_REQUESTS_PER_HOUR} per hour)`,
    );

    next();
  };
}

/**
 * Token tracking middleware - logi porabo tokenov
 */
export function tokenTracker(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    // Če je v odgovoru podatek o tokenih, ga logi
    if (data.tokens) {
      console.log(`Token usage: ${data.tokens} tokens for user ${req.user?.id || 'anonymous'}`);
    }

    return originalJson(data);
  };

  next();
}

/**
 * Reset rate limits za določenega userja (admin function)
 * @param {string} userId - User ID
 */
export function resetUserRateLimits(userId) {
  const keys = rateLimitStore.keys().filter((key) => key.includes(userId));
  keys.forEach((key) => rateLimitStore.del(key));
  console.log(`🔄 Reset rate limits for user ${userId}`);
}

/**
 * Pridobi rate limit stats
 * @returns {Object} Statistika
 */
export function getRateLimitStats() {
  const allKeys = rateLimitStore.keys();
  const stats = {
    totalActiveUsers: new Set(allKeys.map((key) => key.split('_')[2])).size,
    requests: allKeys.length,
    byType: {
      description: allKeys.filter((k) => k.includes('description')).length,
      program: allKeys.filter((k) => k.includes('program')).length,
    },
  };
  return stats;
}
