import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cases } from '../evaluation/cases.js';
import { runCase } from '../evaluation/run.js';
import { hashEmbedder } from '../rag/embed.js';
import { NOW, startDb } from './helpers.js';

let stop;
beforeAll(async () => { stop = await startDb(); });
afterAll(async () => { await stop(); });

describe('evaluation set', () => {
  it.each(cases.map((c) => [c.name, c]))('%s', async (_name, c) => {
    const r = await runCase(c, { embedder: hashEmbedder, now: () => NOW });
    expect(r.verdict).toBe(c.verdict);
    expect(r.codes).toEqual([...c.codes].sort());
    expect(r.citationsOk).toBe(true);
  });
});
