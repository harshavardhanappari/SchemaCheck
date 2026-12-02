const RETRYABLE = new Set([500, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Minimal Gemini REST client. Returns null when no key is set, which selects template mode.
 *
 * Quota matters: the free tier allows only a few calls a day, so identical prompts are answered from a
 * small in-memory cache, and a "quota used up" reply is never retried (retrying cannot help).
 */
export function createGeminiClient({ apiKey, model = 'gemini-3.8-flash', timeoutMs = 6_000, retries = 1, cacheSize = 200 } = {}) {
  if (!apiKey) return null;
  const cache = new Map();

  async function once(prompt) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        }),
        signal: AbortSignal.timeout(timeoutMs)
      }
    );
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const message = String(body?.error?.message ?? '');
      const quota = res.status === 429 && /quota|billing/i.test(message);
      const err = new Error(quota ? 'AI quota used up for now (Google free tier limit)' : `LLM request failed with status ${res.status}`);
      // A per-minute 429 can clear in a moment; a daily quota cannot, so do not spend a retry on it.
      err.retryable = quota ? false : RETRYABLE.has(res.status) || res.status === 429;
      throw err;
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('LLM returned no text');
    return text;
  }

  return {
    name: model,
    async generate(prompt) {
      if (cache.has(prompt)) return cache.get(prompt);
      for (let attempt = 0; ; attempt++) {
        try {
          const text = await once(prompt);
          if (cache.size >= cacheSize) cache.delete(cache.keys().next().value);
          cache.set(prompt, text);
          return text;
        } catch (err) {
          const retryable = err.retryable ?? err.name === 'TimeoutError';
          if (!retryable || attempt >= retries) throw err;
          await sleep(700 * (attempt + 1));
        }
      }
    }
  };
}
