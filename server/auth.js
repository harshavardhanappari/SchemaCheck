import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

// Simulated sign-in for the demo. There are no accounts: an applicant gets an anonymous session,
// a reviewer must give a demo PIN. Tokens are HMAC-signed so a client cannot make up a role.
const TTL_MS = 8 * 60 * 60 * 1000;
const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function createAuth({ secret = process.env.SESSION_SECRET || randomBytes(32).toString('hex'), reviewerPin = process.env.REVIEWER_PIN || 'review-demo', now = () => Date.now() } = {}) {
  const sign = (payload) => createHmac('sha256', secret).update(payload).digest('base64url');

  function issue(role, cid = randomUUID()) {
    const payload = b64(JSON.stringify({ role, cid, exp: now() + TTL_MS }));
    return { token: `${payload}.${sign(payload)}`, role, expiresAt: now() + TTL_MS };
  }

  function verifyToken(token) {
    const [payload, sig] = String(token ?? '').split('.');
    if (!payload || !sig) return null;
    const expected = Buffer.from(sign(payload));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
      if (!['applicant', 'reviewer'].includes(data.role) || typeof data.cid !== 'string' || data.exp < now()) return null;
      return data;
    } catch {
      return null;
    }
  }

  function pinOk(pin) {
    const a = Buffer.from(String(pin ?? ''));
    const b = Buffer.from(reviewerPin);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Reads the bearer token if there is one. Does not reject; routes decide what they need. */
  const attach = (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    req.session = header.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
    next();
  };

  const need = (...roles) => (req, res, next) => {
    if (!req.session) return res.status(401).json({ error: 'Sign in first' });
    if (roles.length && !roles.includes(req.session.role)) return res.status(403).json({ error: 'Your role cannot do this' });
    next();
  };

  return { issue, verifyToken, pinOk, attach, need };
}
