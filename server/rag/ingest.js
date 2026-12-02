import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectMongo } from '../db.js';
import { PolicyChunk } from '../models/index.js';
import { defaultEmbedder } from './embed.js';

const POLICY_DIR = fileURLToPath(new URL('../../data/policies/', import.meta.url));

/**
 * One chunk per "[ID] text" clause line. Clause ids are what the rules engine cites.
 * Splits on \r?\n because Git for Windows checks files out with CRLF endings, and a
 * trailing \r would stop every clause matching (giving zero chunks).
 */
export function parsePolicy(schemeId, raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.match(/^\[([A-Z]+-\d+)\]\s+(.+)$/))
    .filter(Boolean)
    .map(([, clauseId, text]) => ({ schemeId, clauseId, text }));
}

export async function ingest(embedder, dir = POLICY_DIR) {
  let count = 0;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.txt'))) {
    const schemeId = path.basename(file, '.txt');
    const chunks = parsePolicy(schemeId, readFileSync(path.join(dir, file), 'utf8'));
    const docs = [];
    for (const c of chunks) docs.push({ ...c, embedder: embedder.name, embedding: await embedder.embed(c.text) });
    await PolicyChunk.deleteMany({ schemeId, embedder: embedder.name });
    await PolicyChunk.insertMany(docs);
    count += docs.length;
  }
  return count;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  (await import('dotenv')).config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
  await connectMongo(process.env.MONGO_URI ?? 'mongodb://localhost:27017/schemecheck');
  const embedder = await defaultEmbedder();
  const n = await ingest(embedder);
  console.log(`Ingested ${n} policy chunks with ${embedder.name}`);
  await mongoose.disconnect();
}
