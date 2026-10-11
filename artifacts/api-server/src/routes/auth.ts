import { createHmac, timingSafeEqual } from 'node:crypto';
import { Router, type Request, type RequestHandler } from 'express';

type Identity = { email: string; role: 'admin' | 'worker' };
const accounts = [
  { email: 'admin@factory.com', password: 'admin123', role: 'admin' as const },
  { email: 'worker@factory.com', password: 'worker123', role: 'worker' as const },
];
const cookie = 'jahez_session';
function signature(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('Session signing is not configured');
  return createHmac('sha256', secret).update(payload).digest('base64url');
}
export function identity(req: Request): Identity | null {
  try {
    const token = req.headers.cookie?.split(';').map(x => x.trim()).find(x => x.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
    if (!token) return null;
    const [payload, sig] = token.split('.');
    const expected = Buffer.from(signature(payload));
    const actual = Buffer.from(sig ?? '');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!Number.isFinite(data.exp) || data.exp < Date.now()) return null;
    const account = accounts.find(x => x.email === data.email && x.role === data.role);
    return account ? { email: account.email, role: account.role } : null;
  } catch { return null; }
}
export const signedIn: RequestHandler = (req, res, next) => {
  const user = identity(req);
  if (!user) { res.status(401).json({ error: 'Sign in required' }); return; }
  res.locals.identity = user;
  next();
};
export const managerOnly: RequestHandler = (req, res, next) => {
  if (res.locals.identity?.role !== 'admin') { res.status(403).json({ error: 'Manager access required' }); return; }
  next();
};
export const sameSiteWrite: RequestHandler = (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)
    && (req.get('sec-fetch-site') === 'cross-site' || !req.is('application/json'))) {
    res.status(403).json({ error: 'Same-site JSON request required' }); return;
  }
  next();
};
const router = Router();
router.post('/auth/login', sameSiteWrite, (req, res) => {
  const user = accounts.find(x => x.email === req.body?.email && x.password === req.body?.password);
  if (!user) { res.status(401).json({ error: 'Invalid credentials' }); return; }
  try {
    const data = { email: user.email, role: user.role };
    const payload = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 8 * 3600000 })).toString('base64url');
    res.cookie(cookie, `${payload}.${signature(payload)}`, { httpOnly: true, sameSite: 'strict', secure: req.secure || req.get('x-forwarded-proto') === 'https', maxAge: 8 * 3600000, path: '/api' });
    res.json(data);
  } catch { res.status(503).json({ error: 'Sign-in unavailable' }); }
});
router.post('/auth/logout', sameSiteWrite, (_req, res) => {
  res.clearCookie(cookie, { path: '/api' });
  res.json({ ok: true });
});
export default router;
