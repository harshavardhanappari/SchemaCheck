import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGeminiClient } from '../rag/llm.js';

// A fake fetch that returns these HTTP statuses in order, one per call; 200 carries a Gemini-shaped body.
function stubFetch(...statuses) {
  const fetch = vi.fn(async () => {
    const status = statuses.shift();
    return {
      ok: status === 200,
      status,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] })
    };
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe('Gemini client', () => {
  it('returns null without an API key, which selects template mode', () => {
    expect(createGeminiClient({ apiKey: '' })).toBeNull();
  });

  it('retries a busy (429) response and then succeeds', async () => {
    const fetch = stubFetch(429, 200);
    const llm = createGeminiClient({ apiKey: 'test-key' });
    await expect(llm.generate('hi')).resolves.toBe('{"ok":true}');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry a client error (400)', async () => {
    const fetch = stubFetch(400);
    const llm = createGeminiClient({ apiKey: 'test-key' });
    await expect(llm.generate('hi')).rejects.toThrow('400');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('gives up after the allowed retries', async () => {
    const fetch = stubFetch(503, 503);
    const llm = createGeminiClient({ apiKey: 'test-key' });
    await expect(llm.generate('hi')).rejects.toThrow('503');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
