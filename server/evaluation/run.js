import { getScheme } from '../rules/engine.js';
import { runCheck } from '../services/check.js';

/** Runs one case through the real pipeline and says whether every reason cites its mapped clause. */
export async function runCase(c, { embedder, llm = null, now }) {
  const scheme = getScheme(c.input.schemeId);
  const doc = await runCheck({ scheme, input: c.input, ownerId: 'evaluation', embedder, llm, now });
  const codes = doc.reasons.map((r) => r.code).sort();
  const items = doc.explanation.items;
  const citationsOk = doc.reasons.every((r, i) => items[i]?.clauseId === scheme.clauses[r.code] && Boolean(items[i]?.excerpt));
  return { verdict: doc.verdict, codes, citationsOk, mode: doc.explanation.mode };
}
