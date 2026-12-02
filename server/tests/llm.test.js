import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGeminiClient } from '../rag/llm.js';

const reply = (text) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });
const failure = (status, message = '') => ({ ok: false, status, json: async () => ({ error: { message } }) });

afterEach(() => vi.unstubAllGlobals());

describe('Gemini client', () => {
  it('is off without a key, which selects template mode', () => {
    expect(createGeminiClient({ apiKey: '' })).toBeNull();
  });

  it('answers the same prompt from its cache, so repeated demos do not use quota', async () => {
    const fetchMock = vi.fn(async () => reply('{"summary":"s","items":[]}'));
    vi.stubGlobal('fetch', fetchMock);
    const llm = createGeminiClient({ apiKey: 'k' });
    await llm.generate('same prompt');
    await llm.generate('same prompt');
    await llm.generate('another prompt');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries a busy server once and then succeeds', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(failure(503, 'high demand')).mockResolvedValueOnce(reply('ok'));
    vi.stubGlobal('fetch', fetchMock);
    expect(await createGeminiClient({ apiKey: 'k' }).generate('p')).toBe('ok');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gives up after the retry budget on a server that stays busy', async () => {
    const fetchMock = vi.fn(async () => failure(503, 'high demand'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(createGeminiClient({ apiKey: 'k' }).generate('p')).rejects.toThrow(/503/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry a used-up daily quota and says so plainly', async () => {
    const fetchMock = vi.fn(async () => failure(429, 'You exceeded your current quota, please check your plan and billing details.'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(createGeminiClient({ apiKey: 'k' }).generate('p')).rejects.toThrow(/quota used up/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(failure(429, 'quota exceeded')).mockResolvedValueOnce(reply('later'));
    vi.stubGlobal('fetch', fetchMock);
    const llm = createGeminiClient({ apiKey: 'k' });
    await expect(llm.generate('p')).rejects.toThrow();
    expect(await llm.generate('p')).toBe('later');
  });
});
