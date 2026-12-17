// Password hashing (PBKDF2-SHA256 via Web Crypto) and signed session cookies.
import { getSignedCookie, setSignedCookie, deleteCookie } from 'hono/cookie';

// Workers' free plan has a small CPU budget per request, so the iteration count is
// kept moderate. The hash stores its own iteration count, so it can be raised later.
const ITERATIONS = 25000;
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(bits)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iter, salt, hash] = String(stored || '').split('$');
  if (scheme !== 'pbkdf2') return false;
  const bits = new Uint8Array(await derive(password, unb64(salt), Number(iter)));
  const expected = unb64(hash);
  if (bits.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ expected[i];
  return diff === 0;
}

const COOKIE = 'of_sess';
const MAX_AGE = 30 * 24 * 3600;

// The signing key comes from the SESSION_SECRET secret if set; otherwise one is generated once
// and kept in the private settings table, so a fresh deploy works without manual setup.
let cachedSecret = null;
async function secret(c) {
  if (c.env.SESSION_SECRET && c.env.SESSION_SECRET.length >= 16) return c.env.SESSION_SECRET;
  if (cachedSecret) return cachedSecret;
  const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first();
  if (row) return (cachedSecret = row.value);
  const fresh = b64(crypto.getRandomValues(new Uint8Array(32)));
  await c.env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('session_secret', ?)").bind(fresh).run();
  const saved = await c.env.DB.prepare("SELECT value FROM settings WHERE key = 'session_secret'").first();
  return (cachedSecret = saved.value);
}

export async function readSession(c) {
  const raw = await getSignedCookie(c, await secret(c), COOKIE);
  if (!raw) return {};
  try {
    const s = JSON.parse(raw);
    if (s.exp && s.exp < Date.now()) return {};
    return s;
  } catch {
    return {};
  }
}

export async function writeSession(c, data) {
  const value = JSON.stringify({ ...data, exp: Date.now() + MAX_AGE * 1000 });
  await setSignedCookie(c, COOKIE, value, await secret(c), {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: MAX_AGE,
  });
}

export function clearSession(c) {
  deleteCookie(c, COOKIE, { path: '/' });
}
