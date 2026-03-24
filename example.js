import { AzureOpenAI } from 'openai';
import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const embeddingClient = new AzureOpenAI({
  apiKey: requireEnv('AZURE_EMBEDDING_API_KEY'),
  endpoint: process.env.AZURE_OPENAI_ENDPOINT || 'https://koncerti-ai.openai.azure.com',
  apiVersion: '2023-05-15',
  deployment: 'embedding',
});

// Azure OpenAI configuration for GPT
const gptClient = new AzureOpenAI({
  apiKey: requireEnv('AZURE_GPT_API_KEY'),
  endpoint:
    process.env.AZURE_GPT_ENDPOINT ||
    'https://gj510-mjrh65v3-swedencentral.openai.azure.com',
  apiVersion: '2023-05-15',
  deployment: 'gpt',
});

// Test embedding generation
async function testEmbedding() {
  try {
    console.log('Testing Azure OpenAI Embeddings...');

    const response = await embeddingClient.embeddings.create({
      model: 'embedding',
      input: 'This is a test sentence for embedding generation.',
    });

    console.log('✅ Embedding generated successfully!');
    console.log('Embedding dimensions:', response.data[0].embedding.length);
    console.log('First 5 values:', response.data[0].embedding.slice(0, 5));

    return response.data[0].embedding;
  } catch (error) {
    console.error('❌ Embedding Error:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

async function testGPT() {
  try {
    console.log('\nTesting Azure OpenAI GPT...');

    const response = await gptClient.chat.completions.create({
      model: 'gpt',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant for a concert booking platform.',
        },
        {
          role: 'user',
          content: 'What are the benefits of booking concert tickets online?',
        },
      ],
      max_completion_tokens: 1000,
      temperature: 1,
    });

    console.log('✅ GPT response generated successfully!');
    console.log('Full response object:', JSON.stringify(response, null, 2));
    console.log('Response:', response.choices[0].message.content);
    console.log('Finish reason:', response.choices[0].finish_reason);
    console.log('Tokens used:', response.usage.total_tokens);

    return response.choices[0].message.content;
  } catch (error) {
    console.error('❌ GPT Error:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

async function testSemanticSearch() {
  try {
    console.log('\nTesting Semantic Search with Embeddings...');

    const concerts = [
      'Rock festival featuring legendary bands and electric guitars',
      'Classical music evening with symphony orchestra',
      'Electronic dance music party with world-class DJs',
      'Jazz night featuring smooth saxophone performances',
      'Pop concert with chart-topping hits',
    ];

    console.log('Generating embeddings for concerts...');
    const concertEmbeddings = await Promise.all(
      concerts.map(async (concert) => {
        const response = await embeddingClient.embeddings.create({
          model: 'embedding',
          input: concert,
        });
        return {
          text: concert,
          embedding: response.data[0].embedding,
        };
      }),
    );

    const searchQuery = 'I want to watch some metallica';
    console.log(`\nSearching for: "${searchQuery}"`);

    const queryResponse = await embeddingClient.embeddings.create({
      model: 'embedding',
      input: searchQuery,
    });
    const queryEmbedding = queryResponse.data[0].embedding;

    const cosineSimilarity = (a, b) => {
      const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
      const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
      const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
      return dotProduct / (magnitudeA * magnitudeB);
    };

    const results = concertEmbeddings
      .map((concert) => ({
        text: concert.text,
        similarity: cosineSimilarity(queryEmbedding, concert.embedding),
      }))
      .sort((a, b) => b.similarity - a.similarity);

    console.log('\nSearch Results (ranked by similarity):');
    results.forEach((result, index) => {
      console.log(`${index + 1}. [${(result.similarity * 100).toFixed(2)}%] ${result.text}`);
    });
  } catch (error) {
    console.error('❌ Semantic Search Error:', error.message);
  }
}

async function main() {
  console.log('='.repeat(60));
  console.log('Azure OpenAI Integration Test');
  console.log('='.repeat(60));

  await testEmbedding();
  await testGPT();
  await testSemanticSearch();

  console.log('\n' + '='.repeat(60));
  console.log('Tests completed!');
  console.log('='.repeat(60));
}

main().catch(console.error);
