/** Fixed-window rate limiter kept in memory. Fine for one process; a real deployment would share the counters. */
export function rateLimit({ windowMs, max, keyFn, message = 'Too many requests. Please wait a moment and try again.' }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      const retry = Math.ceil((entry.reset - now) / 1000);
      res.set('retry-after', String(retry));
      return res.status(429).json({ error: message, retryAfterSeconds: retry });
    }
    next();
  };
}

/**
 * One line per request: method, path, status, time and role. No bodies, no IP addresses,
 * and ID numbers never appear because they travel in the body, not the URL.
 */
export function requestLog(write = console.log) {
  return (req, res, next) => {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      write(`${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${ms.toFixed(0)}ms ${req.session?.role ?? 'anon'}`);
    });
    next();
  };
}
