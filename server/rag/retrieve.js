import { PolicyChunk } from '../models/index.js';
import { cosine } from './embed.js';

/**
 * Ranks a scheme's policy chunks against a query by cosine similarity.
 * Brute force on purpose: a few hundred chunks do not need a vector index.
 */
export async function retrieve(embedder, schemeId, query, k = 2) {
  const chunks = await PolicyChunk.find({
    schemeId,
    embedder: embedder.name,
  }).lean();

  const queryEmbedding = await embedder.embed(query);

  const rankedChunks = chunks.map((chunk) => ({
    clauseId: chunk.clauseId,
    text: chunk.text,
    score: cosine(queryEmbedding, chunk.embedding),
  }));

  rankedChunks.sort((first, second) => second.score - first.score);

  return rankedChunks.slice(0, k);
}
