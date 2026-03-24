import { AzureOpenAI } from 'openai';
import { createClient } from '@supabase/supabase-js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from root .env
dotenv.config({ path: join(__dirname, '../../.env') });

// Zagon: node data/llm/vectorize-blueprints.js

// Konfiguracija Azure OpenAI Embeddings
const embeddingClient = new AzureOpenAI({
  apiKey: process.env.AZURE_EMBEDDING_API_KEY,
  endpoint: process.env.AZURE_OPENAI_ENDPOINT || 'https://koncerti-ai.openai.azure.com',
  apiVersion: '2023-05-15',
  deployment: 'embedding',
});

// Konfiguracija Supabase
const supabaseClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_API_KEY);

// Blueprint model schema (minimalen za potrebe skripta)
const blueprintSchema = new mongoose.Schema({
  name: String,
  type: String,
  template: String,
  genre: String,
  description: String,
  isActive: Boolean,
  usageCount: Number,
});

const Blueprint = mongoose.model('LLMBlueprint', blueprintSchema, 'llmblueprints');

async function createEmbedding(text) {
  try {
    const response = await embeddingClient.embeddings.create({
      model: 'embedding',
      input: text,
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error('Napaka pri ustvarjanju embeddinga:', error.message);
    throw error;
  }
}

async function vectorizeBlueprints() {
  try {
    console.log('\n' + '='.repeat(60));
    console.log('VECTORIZACIJA KONCERTNIH PROGRAMOV');
    console.log('='.repeat(60) + '\n');

    // 1. Poveži se na MongoDB
    const mongoUri = process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/koncerti';
    console.log('Povezovanje na MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('MongoDB povezan\n');

    // 2. Preberi vse aktivne program blueprinte
    console.log('Branje blueprintov iz MongoDB...');
    const blueprints = await Blueprint.find({
      type: 'program',
      isActive: true,
    }).lean();

    if (blueprints.length === 0) {
      console.log('Ni najdenih aktivnih program blueprintov!');
      return;
    }

    console.log(`Najdenih ${blueprints.length} blueprintov\n`);

    // 3. Počisti Supabase tabelo (optional - odstrani če želiš ohranjati stare podatke)
    console.log('Čiščenje obstoječih vektorjev v Supabase...');
    const { error: deleteError } = await supabaseClient.from('blueprints').delete().neq('id', 0);

    if (deleteError) {
      console.error('Opozorilo pri brisanju:', deleteError.message);
    } else {
      console.log('Stari vektorji izbrisani\n');
    }

    // 4. Vectorizacija in nalaganje v Supabase
    console.log('Začenjam vectorizacijo...\n');
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < blueprints.length; i++) {
      const blueprint = blueprints[i];
      const progress = `[${i + 1}/${blueprints.length}]`;

      try {
        console.log(`${progress} Procesiranje: ${blueprint.name}`);

        // Kombiniran tekst za embedding (bolj bogat kontekst za RAG)
        const contentForEmbedding = `
Naziv: ${blueprint.name}
Žanr: ${blueprint.genre || 'splošno'}
Opis: ${blueprint.description || ''}

Program:
${blueprint.template}
        `.trim();

        // Generiraj embedding
        console.log(`   └─ Generiranje embeddinga...`);
        const embedding = await createEmbedding(contentForEmbedding);

        // Pripravi metadata
        const metadata = {
          name: blueprint.name,
          genre: blueprint.genre || null,
          type: blueprint.type,
          description: blueprint.description || null,
          mongoId: blueprint._id.toString(),
        };

        // Shrani v Supabase
        console.log(`   └─ Shranjevanje v Supabase...`);
        const { error: insertError } = await supabaseClient.from('blueprints').insert({
          content: blueprint.template, // Sam program
          metadata: metadata,
          embedding: embedding,
        });

        if (insertError) {
          console.error(`   └─ Napaka: ${insertError.message}`);
          errorCount++;
        } else {
          console.log(`   └─ Uspešno shranjeno`);
          successCount++;
        }

        // Počakaj 100ms med requesti (rate limiting)
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`   └─ Napaka: ${error.message}`);
        errorCount++;
      }

      console.log(''); // Prazna vrstica med blueprinti
    }

    // 5. Zaključek
    console.log('='.repeat(60));
    console.log('REZULTATI VECTORIZACIJE');
    console.log('='.repeat(60));
    console.log(`Uspešno: ${successCount}`);
    console.log(`Napake:  ${errorCount}`);
    console.log(`Skupaj:  ${blueprints.length}`);
    console.log('='.repeat(60) + '\n');

    if (successCount > 0) {
      console.log('🎉 Vectorizacija uspešno zaključena!');
      console.log('💡 Vektorji so pripravljeni za RAG iskanje.\n');
    }
  } catch (error) {
    console.error('\nKRITIČNA NAPAKA:', error.message);
    console.error(error.stack);
  } finally {
    // Zapri MongoDB povezavo
    await mongoose.disconnect();
    console.log('MongoDB povezava zaprta.\n');
  }
}

// Zaženi skripto
vectorizeBlueprints().catch((error) => {
  console.error('Neobdelovana napaka:', error);
  process.exit(1);
});
