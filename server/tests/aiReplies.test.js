import { describe, expect, it } from 'vitest';
import { verify } from '../rag/explain.js';
import { accepted, misses, rejected } from '../evaluation/replies.js';

// Recorded replies: what a model might plausibly send back, run through the same verify()
// used in production. No live model is called, so these test the safety checks, not the model.
const ok = (summary, items) => JSON.stringify({ summary, items });

describe('verify(): replies that must be accepted', () => {
  it.each(accepted)('%s', (_n, verdict, reasons, reply) => {
    expect(() => verify(reply, verdict, reasons)).not.toThrow();
  });

  it('accepts JSON wrapped in a markdown code fence, which models often add', () => {
    const fenced = '```json\n' + ok('One document is missing.', [{ code: 'MISSING_DOC', text: 'Add it.' }]) + '\n```';
    expect(() => verify(fenced, 'not_ready', [{ code: 'MISSING_DOC' }])).not.toThrow();
  });
});

describe('verify(): replies that must be rejected', () => {
  it.each(rejected)('%s', (_n, verdict, reasons, reply, why) => {
    expect(() => verify(reply, verdict, reasons)).toThrow(why);
  });
});

// Misleading replies that slip past the pattern check. Listed so the limitation is visible and tested,
// not hidden. The verdict and citations still come from the engine.
describe('verify(): known limitation, misleading wording the pattern check does not catch', () => {
  it.each(misses)('still accepted: %s', (_n, verdict, reasons, reply) => {
    expect(() => verify(reply, verdict, reasons)).not.toThrow();
  });
});
