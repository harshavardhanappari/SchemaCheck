import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectMongo } from './db.js';
import { defaultEmbedder } from './rag/embed.js';
import { ingest } from './rag/ingest.js';
import { createGeminiClient } from './rag/llm.js';
import { PolicyChunk } from './models/index.js';

// npm runs workspace scripts from server/, so point dotenv at the root .env explicitly.
config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

async function connectDatabase(uri) {
  try {
    await connectMongo(uri, { serverSelectionTimeoutMS: 5000 });
    return null;
  } catch (err) {
    let MongoMemoryServer;
    try {
      ({ MongoMemoryServer } = await import('mongodb-memory-server'));
    } catch {
      throw err;
    }
    console.warn(`Local MongoDB unavailable (${err.message}); starting embedded MongoDB...`);
    const mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('schemecheck'));
    return mongod;
  }
}

const port = Number(process.env.PORT ?? 3000);
const mongod = await connectDatabase(process.env.MONGO_URI ?? 'mongodb://localhost:27017/schemecheck');

const embedder = await defaultEmbedder();
if (!(await PolicyChunk.exists({ embedder: embedder.name }))) {
  if (mongod) {
    const count = await ingest(embedder);
    console.log(`Ingested ${count} policy chunks with ${embedder.name}`);
  } else {
    console.warn(`No policy chunks for ${embedder.name}. Run "npm run ingest" so explanations can cite the policy.`);
  }
}
const llm = createGeminiClient({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL });
console.log(llm ? `AI mode: ${llm.name}` : 'Template mode (no GEMINI_API_KEY)');

const server = createApp({ embedder, llm }).listen(port, () => console.log(`API on http://localhost:${port}`));

if (mongod) {
  const shutdown = async () => {
    server.close();
    await mongoose.disconnect().catch(() => {});
    await mongod.stop().catch(() => {});
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
