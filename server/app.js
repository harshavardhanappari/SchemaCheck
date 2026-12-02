import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applicationsRouter } from './routes/applications.js';
import { createAuth } from './auth.js';
import { rateLimit, requestLog } from './middleware.js';

const CLIENT_DIST = fileURLToPath(new URL('../client/dist', import.meta.url));
const DEFAULT_LIMITS = { general: { windowMs: 60_000, max: 240 }, check: { windowMs: 60_000, max: 20 } };

/**
 * `limits: null` turns rate limiting off (used by most tests). `log` is a function that takes one line,
 * or false for silence.
 */
export function createApp({ embedder, llm = null, now, auth = createAuth(), limits = DEFAULT_LIMITS, log = process.env.NODE_ENV === 'test' ? false : console.log } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' });
    next();
  });
  app.use(express.json({ limit: '20kb' }));
  app.use(auth.attach);
  if (log) app.use(requestLog(log));

  if (limits) {
    // Sessions are keyed by their anonymous id, everyone else by address.
    const keyFn = (req) => req.session?.cid ?? req.ip;
    app.use('/api', rateLimit({ ...limits.general, keyFn }));
    app.use('/api/applications/check', rateLimit({ ...limits.check, keyFn, message: 'Too many checks in a short time. Please wait a minute and try again.' }));
  }

  app.get('/api/health', (_req, res) => res.json({ ok: true, ai: llm ? llm.name : 'template' }));
  app.use('/api', applicationsRouter({ embedder, llm, auth, now }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  if (existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (_req, res) => res.sendFile('index.html', { root: CLIENT_DIST }));
  }

  // Malformed JSON and anything unexpected: a safe message, never a stack trace.
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
