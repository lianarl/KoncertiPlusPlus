import axios from 'axios';

/**
 * EUR → ETH konverzijski servis
 * Uporablja CoinGecko API za pridobivanje trenutne cene ETH
 */

// Cache za ETH ceno (refresh na 1 minuto)
let cachedEthPrice = null;
let lastFetchTime = null;
const CACHE_DURATION = 60 * 1000; // 1 minuta v milisekundah

/**
 * Pridobi trenutno ceno ETH v EUR
 * @returns {Promise<number>} Cena ETH v EUR
 */
const getEthPrice = async () => {
  try {
    const now = Date.now();

    // Preveri cache
    if (cachedEthPrice && lastFetchTime && now - lastFetchTime < CACHE_DURATION) {
      console.log('Using cached ETH price:', cachedEthPrice, 'EUR');
      return cachedEthPrice;
    }

    // Pridobi svežo ceno iz CoinGecko API
    const response = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: {
        ids: 'ethereum',
        vs_currencies: 'eur',
      },
      timeout: 5000, // 5 sekund timeout
    });

    const ethPrice = response.data.ethereum.eur;

    if (!ethPrice || typeof ethPrice !== 'number') {
      throw new Error('Invalid ETH price from API');
    }

    // Posodobi cache
    cachedEthPrice = ethPrice;
    lastFetchTime = now;

    console.log('Fetched fresh ETH price:', ethPrice, 'EUR');
    return ethPrice;
  } catch (error) {
    console.error('Error fetching ETH price:', error.message);

    // Če imamo cached vrednost, jo uporabimo kot fallback
    if (cachedEthPrice) {
      console.log('Using stale cached ETH price:', cachedEthPrice, 'EUR');
      return cachedEthPrice;
    }

    // Če ni cache-a, uporabimo približno vrednost (za development)
    const fallbackPrice = 2500; // Približna vrednost za testiranje
    console.warn(`Using fallback ETH price: ${fallbackPrice} EUR`);
    return fallbackPrice;
  }
};

/**
 * Pretvori EUR v ETH
 * @param {number} eurAmount - Znesek v EUR
 * @returns {Promise<number>} Znesek v ETH
 */
const convertEurToEth = async (eurAmount) => {
  if (!eurAmount || typeof eurAmount !== 'number' || eurAmount <= 0) {
    throw new Error('Invalid EUR amount');
  }

  const ethPrice = await getEthPrice();
  const ethAmount = eurAmount / ethPrice;

  console.log(`Conversion: ${eurAmount} EUR = ${ethAmount.toFixed(6)} ETH`);
  return ethAmount;
};

/**
 * Pretvori ETH v EUR
 * @param {number} ethAmount - Znesek v ETH
 * @returns {Promise<number>} Znesek v EUR
 */
const convertEthToEur = async (ethAmount) => {
  if (!ethAmount || typeof ethAmount !== 'number' || ethAmount <= 0) {
    throw new Error('Invalid ETH amount');
  }

  const ethPrice = await getEthPrice();
  const eurAmount = ethAmount * ethPrice;

  console.log(`Conversion: ${ethAmount.toFixed(6)} ETH = ${eurAmount.toFixed(2)} EUR`);
  return eurAmount;
};

/**
 * Počisti cache (uporabno za testiranje)
 */
const clearCache = () => {
  cachedEthPrice = null;
  lastFetchTime = null;
  console.log('ETH price cache cleared');
};

export default {
  getEthPrice,
  convertEurToEth,
  convertEthToEur,
  clearCache,
};
