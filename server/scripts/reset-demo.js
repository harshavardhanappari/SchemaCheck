// Puts the demo back to a known state: clears saved applications, reloads the policy text,
// and adds a few submitted applications so the reviewer view has something to show.
// Run with: npm run reset-demo   (needs MongoDB running)
import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectMongo } from '../db.js';
import { Application } from '../models/index.js';
import { ingest } from '../rag/ingest.js';
import { defaultEmbedder } from '../rag/embed.js';
import { getScheme } from '../rules/engine.js';
import { runCheck } from '../services/check.js';
import { cases } from '../evaluation/cases.js';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
await connectMongo(process.env.MONGO_URI ?? 'mongodb://localhost:27017/schemecheck');

const removed = (await Application.deleteMany({})).deletedCount;
const embedder = await defaultEmbedder();
const chunks = await ingest(embedder);

// Seeded rows belong to a made-up owner, so applicants never see them; reviewers see the submitted ones.
const pick = ['Complete application, eligible', 'Farm subsidy, complete', 'Scholarship, complete'];
let submitted = 0;
for (const name of pick) {
  const c = cases.find((x) => x.name === name);
  const doc = await runCheck({ scheme: getScheme(c.input.schemeId), input: c.input, ownerId: 'demo-seed', embedder, llm: null, now: () => new Date() });
  if (doc.verdict === 'ready') { doc.status = 'submitted'; doc.submittedAt = new Date(); await doc.save(); submitted += 1; }
}
console.log(`Removed ${removed} applications, loaded ${chunks} policy chunks, seeded ${submitted} submitted applications for the reviewer view.`);
await mongoose.disconnect();
