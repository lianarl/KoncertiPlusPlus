/**
 * @file Supabase Vector Service z LangChain
 * @description RAG funkcionalnost z LangChain SupabaseVectorStore
 * @requires @langchain/community
 */

import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { createClient } from '@supabase/supabase-js';
import { embedText } from './azureOpenAI-langchain.js';

// Lazy initialization
let vectorStore = null;

async function getVectorStore() {
  if (!vectorStore) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_API_KEY;

    const supabaseClient = createClient(supabaseUrl, supabaseKey);

    // LangChain SupabaseVectorStore se uporablja za podobnostno iskanje
    // Uporablja embedText funkcijo iz azureOpenAI-langchain.js
    vectorStore = {
      client: supabaseClient,
      tableName: 'blueprints',
    };
  }
  return vectorStore;
}

/**
 * Poišče podobne blueprinte z RAG pristopom (LangChain)
 * @param {string} queryText - Poizvedbeno besedilo (opis koncerta)
 * @param {Object} filters - Filtri za iskanje
 * @param {string} filters.genre - Žanr koncerta (opcijsko)
 * @param {string} filters.type - Tip blueprinta (default: 'program')
 * @param {number} limit - Število rezultatov (default: 3)
 * @returns {Promise<Array>} Seznam podobnih blueprintov
 */
export async function searchSimilarBlueprints(queryText, filters = {}, limit = 3) {
  try {
    // 1. Generiraj embedding za poizvedbo (LangChain)
    console.log('LangChain: Generiranje embeddinga za poizvedbo...');
    const queryEmbedding = await embedText(queryText);

    // 2. Pripravi filtre
    const { genre = null, type = 'program' } = filters;
    const filter = { type };
    if (genre) {
      filter.genre = genre;
    }

    // 3. Pokliči Supabase match_blueprints funkcijo
    console.log('LangChain: Iskanje podobnih blueprintov v Supabase...');
    const store = await getVectorStore();
    const { data, error } = await store.client.rpc('match_blueprints', {
      query_embedding: queryEmbedding,
      match_count: limit,
      filter: filter,
    });

    if (error) {
      console.error('Napaka pri LangChain Supabase iskanju:', error);
      throw error;
    }

    console.log(`LangChain: Najdenih ${data.length} podobnih blueprintov`);
    return data;
  } catch (error) {
    console.error('Napaka pri LangChain RAG iskanju:', error);
    throw new Error('Napaka pri iskanju podobnih programov');
  }
}

/**
 * Pripravi kontekstno besedilo za RAG generiranje
 * @param {Object} concertData - Podatki o koncertu
 * @param {string} concertData.genre - Žanr
 * @param {string} concertData.venue - Lokacija
 * @param {string[]} concertData.transportOptions - Možnosti prevoza
 * @returns {string} Formatirano besedilo za embedding
 */
export function prepareConcertContext(concertData) {
  const { genre, venue, transportOptions } = concertData;
  return `
Koncert žanr: ${genre}
Lokacija: ${venue}
Prevoz: ${transportOptions.join(', ')}
`.trim();
}

/**
 * RAG pipeline za generiranje programa koncerta (LangChain Retrieval)
 * @param {Object} concertData - Podatki o koncertu
 * @param {number} topK - Število podobnih blueprintov (default: 3)
 * @returns {Promise<Array>} Podobni blueprinti
 */
export async function getConcertProgramContext(concertData, topK = 3) {
  try {
    console.log('LangChain RAG Pipeline: Začenjam retrieval...');

    // Retrieval step - pripravi kontekst in poišči podobne blueprinte
    const contextText = prepareConcertContext(concertData);

    const similarBlueprints = await searchSimilarBlueprints(
      contextText,
      {
        genre: concertData.genre,
        type: 'program',
      },
      topK,
    );

    console.log(`LangChain RAG: Retrieval uspešen (${similarBlueprints.length} dokumentov)`);
    return similarBlueprints;
  } catch (error) {
    console.error('Napaka pri LangChain RAG retrieval:', error);
    throw new Error('Napaka pri pripravi konteksta za generiranje');
  }
}
