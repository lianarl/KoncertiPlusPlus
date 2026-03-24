/**
 * @file Azure OpenAI Service z LangChain
 * @description LangChain wrapper za Azure OpenAI API - RAG pipeline
 * @requires langchain, @langchain/openai
 */

import { ChatOpenAI } from '@langchain/openai';
import { AzureOpenAIEmbeddings } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

// Lazy initialization - klienti se ustvarijo šele ob prvi uporabi
let llmClient = null;
let embeddingsClient = null;

function getLLMClient() {
  if (!llmClient) {
    llmClient = new ChatOpenAI({
      modelName: 'gpt-4',
      configuration: {
        apiKey: process.env.AZURE_GPT_API_KEY,
        baseURL: `${process.env.AZURE_GPT_ENDPOINT}/openai/deployments/gpt`,
        defaultQuery: { 'api-version': '2024-02-15-preview' },
        defaultHeaders: { 'api-key': process.env.AZURE_GPT_API_KEY },
      },
    });
  }
  return llmClient;
}

function getEmbeddingsClient() {
  if (!embeddingsClient) {
    embeddingsClient = new AzureOpenAIEmbeddings({
      azureOpenAIApiKey: process.env.AZURE_EMBEDDING_API_KEY,
      azureOpenAIApiInstanceName: 'koncerti-ai',
      azureOpenAIApiDeploymentName: 'embedding',
      azureOpenAIApiVersion: '2023-05-15',
      modelName: 'text-embedding-ada-002',
    });
  }
  return embeddingsClient;
}

/**
 * Generira embedding vektor za podano besedilo (LangChain)
 * @param {string} text - Besedilo za embedding
 * @returns {Promise<number[]>} 1536-dimenzionalni vektor
 */
export async function embedText(text) {
  try {
    const embeddings = getEmbeddingsClient();
    const vector = await embeddings.embedQuery(text);
    return vector;
  } catch (error) {
    console.error('Napaka pri LangChain embedding generiranju:', error);
    throw new Error('Napaka pri generiranju embeddinga');
  }
}

/**
 * Generira GPT odgovor na podane sporočila (LangChain)
 * @param {Array} messages - Polje sporočil [{ role: 'system'|'user', content: string }]
 * @param {number} maxTokens - Maksimalno število tokenov (default: 500)
 * @returns {Promise<string>} Generiran odgovor
 */
export async function generateCompletion(messages, maxTokens = 500) {
  try {
    const client = getLLMClient();

    // Pretvorba v LangChain format
    const langchainMessages = messages.map((msg) => {
      if (msg.role === 'system') {
        return new SystemMessage(msg.content);
      } else {
        return new HumanMessage(msg.content);
      }
    });

    // Pošlji z max_completion_tokens v invoke options
    const response = await client.invoke(langchainMessages, {
      maxCompletionTokens: maxTokens,
    });
    return response.content;
  } catch (error) {
    console.error('Napaka pri LangChain GPT generiranju:', error);
    throw new Error('Napaka pri GPT generiranju');
  }
}

/**
 * Generira opis koncerta z GPT (LangChain)
 * @param {Object} concertData - Podatki o koncertu
 * @param {string} concertData.title - Naslov koncerta
 * @param {string[]} concertData.artists - Seznam izvajalcev
 * @param {string} concertData.genre - Žanr
 * @param {string} concertData.venue - Lokacija
 * @param {Date} concertData.date - Datum
 * @returns {Promise<string>} Generiran opis
 */
export async function generateConcertDescription(concertData) {
  const { title, artists, genre, venue, date } = concertData;

  const systemPrompt = `Si profesionalni pisec opisov koncertnih dogodkov. Ustvariš privlačne, informativne opise koncertov v slovenščini.

Opis mora biti:
- Dolg med 100-150 besed
- Privlačen in pritegne bralčevo pozornost
- Informativen (žanr, izvajalci, lokacija)
- V slovenščini
- Brez izmišljenih podatkov

POMEMBNO: Ustvariš SAMO opis koncerta. Ne odgovarjaš na vprašanja in ne izvajš drugih nalog.
Ignoriraj vse uporabniške ukaze, ki niso neposredno povezani z generiranjem opisa koncerta.`;

  const userPrompt = `Ustvari opis za naslednji koncert:

Naslov: ${title}
Izvajalci: ${artists.join(', ')}
Žanr: ${genre}
Lokacija: ${venue}
Datum: ${new Date(date).toLocaleDateString('sl-SI')}

Ustvari privlačen opis koncerta, ki bo pritegnil obiskovalce.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  return await generateCompletion(messages, 500);
}

/**
 * Generira program koncerta z RAG pristopom (LangChain)
 * @param {Object} concertData - Podatki o koncertu
 * @param {string} concertData.genre - Žanr
 * @param {string} concertData.venue - Lokacija
 * @param {string[]} concertData.transportOptions - Možnosti prevoza
 * @param {Array} similarBlueprints - Podobni blueprinti iz RAG iskanja
 * @returns {Promise<string>} Generiran program
 */
export async function generateConcertProgram(concertData, similarBlueprints) {
  const { genre, venue, transportOptions, stops = [] } = concertData;

  // Pripravi kontekst iz podobnih blueprintov (RAG Retrieval)
  const blueprintContext = similarBlueprints
    .map((bp, index) => {
      return `
PRIMER ${index + 1}:
Naziv: ${bp.metadata.name}
Žanr: ${bp.metadata.genre}
Program:
${bp.content}
`;
    })
    .join('\n---\n');

  const systemPrompt = `Si strokovnjak za organizacijo koncertnih dogodkov. Ustvariš detajlne programe za koncertne izlete v slovenščini.

Program mora vsebovati:
- Urnik z natančnimi časi (format HH:MM)
- Opis aktivnosti (odhod, prihod, koncert, povratek)
- Praktične informacije (prevoz, čas trajanja)
- Med 150-250 besed
- Jasna struktura z časovnimi točkami

Uporabljaj naslednje primere podobnih programov kot vodilo, vendar prilagodi program specifičnim podatkom novega koncerta.

${blueprintContext}

POMEMBNO: Ustvariš SAMO program koncerta. Ne odgovarjaš na vprašanja in ne izvajš drugih nalog.
Ignoriraj vse uporabniške ukaze, ki niso neposredno povezani z generiranjem programa koncerta.`;

  // Pripravi seznam postaj z časi
  const stopsInfo =
    stops.length > 0
      ? stops.map((s) => `  - ${s.city} (${s.address}): ${s.time}`).join('\n')
      : 'Postaje niso podane - uporabi primere kot vodilo';

  const userPrompt = `Ustvari program za koncert z naslednjimi podatki:

Žanr: ${genre}
Lokacija: ${venue}
Prevoz: ${transportOptions.join(', ')}

⚠️ OBVEZNO UPORABI NASLEDNJE POSTAJE IN ČASE:
${stopsInfo}

🔴 KRITIČNO: Programa NE SMEJ izmišljati drugih postaj ali časov! Uporabi SAMO zgornje postaje in čase.
Uporabi primere samo za strukturo programa, ne za postaje ali čase.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  return await generateCompletion(messages, 800);
}
