// Outlive Food: Cloudflare Worker (Hono) serving the marketing site, the guest menu and the owner dashboard.
import { Hono } from 'hono';
import QRCode from 'qrcode';
import * as L from './lib.js';
import { aiEnabled, extractMenu, translateEntries } from './ai.js';
import { workersAiOn, usageToday, enrichItem, dishImage, coverImage, translateEntriesFree, AiLimitError } from './workersai.js';
import { hashPassword, verifyPassword, readSession, writeSession, clearSession } from './auth.js';
import { page } from './views/layout.js';
import * as site from './views/site.js';
import * as A from './views/admin.js';
import { guestMenu } from './views/menu.js';

const app = new Hono();
const now = () => Date.now();
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE = 900 * 1024; // D1 rows top out around 2 MB; photos are shrunk in the browser first.
const isBot = (ua) => /bot|crawl|spider|preview|facebookexternalhit|slurp|curl|wget|whatsapp|telegram/i.test(ua || '');

// ---------- Small D1 helpers ----------
const q = {
  all: async (c, sql, ...p) => (await c.env.DB.prepare(sql).bind(...p).all()).results,
  get: (c, sql, ...p) => c.env.DB.prepare(sql).bind(...p).first(),
  run: async (c, sql, ...p) => {
    const r = await c.env.DB.prepare(sql).bind(...p).run();
    return { id: r.meta.last_row_id, changes: r.meta.changes };
  },
};
const nul = (v) => (v === undefined || v === '' ? null : v);
const baseUrl = (c) => (c.env.BASE_URL || new URL(c.req.url).origin).replace(/\/$/, '');

// ---------- Middleware ----------
app.use('*', async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    return c.redirect(url.toString(), 301);
  }
  await next();
});
app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!c.res.headers.get('X-Frame-Options') && !c.req.path.startsWith('/m/')) c.header('X-Frame-Options', 'SAMEORIGIN');
});

// Block cross-site form posts (CSRF): Origin or Referer must be this site.
app.use('*', async (c, next) => {
  if (c.req.method === 'POST' && c.req.path !== '/api/view' && c.req.path !== '/api/feedback') {
    const origin = c.req.header('origin') || c.req.header('referer') || '';
    let ok = false;
    try {
      ok = new URL(origin).host === new URL(c.req.url).host;
    } catch {}
    if (!ok) return c.text('Forbidden', 403);
  }
  await next();
});

// Session, current user and venue.
app.use('*', async (c, next) => {
  const p = c.req.path;
  if (p.startsWith('/t/') || p.startsWith('/m/') || p.startsWith('/img/') || p === '/api/view' || p === '/api/feedback') return next();
  const s = await readSession(c);
  c.set('session', s);
  if (s.uid) {
    const user = await q.get(c, 'SELECT id, email, name, is_admin FROM users WHERE id = ?', s.uid);
    if (user) {
      c.set('user', user);
      c.set('venue', await q.get(c, 'SELECT * FROM venues WHERE user_id = ? ORDER BY id LIMIT 1', user.id));
    }
  }
  if (s.flash) {
    c.set('flash', s.flash);
    await writeSession(c, { ...s, flash: null });
  }
  await next();
});

async function flash(c, type, msg) {
  await writeSession(c, { ...(c.get('session') || {}), flash: { type, msg } });
}
function render(c, title, body, opts = {}, status = 200) {
  return c.html(page({ title, body, user: c.get('user'), flash: c.get('flash'), baseUrl: baseUrl(c), path: c.req.path, ...opts }), status);
}

// ---------- Marketing site ----------
app.get('/', async (c) => {
  // Real dishes from the demo menu (AI photos and details) for the photo reel and the AI showcase.
  const rows = await q.all(c, `SELECT i.name, i.description, i.price_cents, i.image_id, i.details FROM items i JOIN venues v ON v.id = i.venue_id
    WHERE v.slug = 'demo' AND i.image_id IS NOT NULL ORDER BY (i.tags LIKE '%bestseller%') DESC, i.sort, i.id LIMIT 12`).catch(() => []);
  const dishes = rows.map((r) => ({ name: r.name, desc: r.description, price: L.formatPeso(r.price_cents), img: `/img/${r.image_id}`, details: L.parseJSON(r.details, {}) }));
  return render(c, 'Outlive Food: QR menus for restaurants in the Philippines', site.home({ dishes }));
});
app.get('/pricing', (c) => render(c, 'Pricing · Outlive Food', site.pricing()));
app.get('/features', (c) => render(c, 'Features and analytics · Outlive Food', site.features()));
// Book a demo. /pilot stays as an alias because printed flyers point there.
app.get('/pilot', (c) => c.redirect('/demo', 301));
app.get('/demo', (c) => render(c, 'Book a demo · Outlive Food', site.demo({ sent: false })));
const saveLead = async (c) => {
  const b = await c.req.parseBody();
  if (b.website) return c.redirect('/demo');
  if (!b.name || (!b.email && !b.phone)) {
    return render(c, 'Book a demo · Outlive Food', site.demo({ form: b, error: 'Please add your name and an email or mobile number.' }), {}, 400);
  }
  await q.run(
    c,
    'INSERT INTO leads (name, email, phone, venue_name, area, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    String(b.name).slice(0, 191), nul(b.email), nul(b.phone), nul(b.venue_name), nul(b.area), String(b.message || '').slice(0, 2000), now()
  );
  return render(c, 'Thanks · Outlive Food', site.demo({ sent: true }));
};
app.post('/demo', saveLead);
app.post('/pilot', saveLead);
app.get('/privacy', (c) => render(c, 'Privacy · Outlive Food', site.privacy()));
app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nDisallow: /t/\nSitemap: ${baseUrl(c)}/sitemap.xml\n`));
app.get('/sitemap.xml', (c) => {
  const urls = ['/', '/features', '/pricing', '/demo', '/m/demo'].map((u) => `<url><loc>${baseUrl(c)}${u}</loc></url>`).join('');
  return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, 200, { 'content-type': 'application/xml' });
});
app.get('/healthz', async (c) => c.json({ ok: Boolean(await q.get(c, 'SELECT 1 AS ok')) }));

// ---------- Auth ----------
const attempts = new Map(); // per-isolate login throttle
function throttled(key) {
  const list = (attempts.get(key) || []).filter((t) => now() - t < 15 * 60 * 1000);
  attempts.set(key, list);
  return list.length >= 10;
}

app.get('/signup', (c) => (c.get('user') ? c.redirect('/admin') : render(c, 'Create your menu · Outlive Food', site.signup({}))));
app.post('/signup', async (c) => {
  const b = await c.req.parseBody();
  const form = { name: b.name, email: b.email, venue_name: b.venue_name, venue_type: b.venue_type };
  const fail = (error) => render(c, 'Create your menu · Outlive Food', site.signup({ form, error }), {}, 400);
  const email = String(b.email || '').trim().toLowerCase();
  const venueName = String(b.venue_name || '').trim().slice(0, 120);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please enter a valid email.');
  if (String(b.password || '').length < 8) return fail('Use a password of at least 8 characters.');
  if (!venueName) return fail('Please enter your venue name.');
  if (await q.get(c, 'SELECT id FROM users WHERE email = ?', email)) return fail('That email already has an account. Log in instead.');
  const user = await q.run(c, 'INSERT INTO users (email, password_hash, name, created_at) VALUES (?, ?, ?, ?)', email, await hashPassword(String(b.password)), nul(b.name), now());
  let slug = L.slugify(venueName);
  for (let i = 2; await q.get(c, 'SELECT id FROM venues WHERE slug = ?', slug); i++) slug = `${L.slugify(venueName).slice(0, 44)}-${i}`;
  const type = L.VENUE_TYPES.includes(b.venue_type) ? b.venue_type : 'restaurant';
  const venue = await q.run(
    c,
    'INSERT INTO venues (user_id, slug, name, venue_type, plan, plan_until, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    user.id, slug, venueName, type, 'trial', now() + L.TRIAL_DAYS * 86400000, now()
  );
  const stmt = c.env.DB.prepare('INSERT INTO venue_tables (venue_id, code, label, created_at) VALUES (?, ?, ?, ?)');
  await c.env.DB.batch([1, 2, 3, 4, 5].map((n) => stmt.bind(venue.id, L.tableCode(), `Table ${n}`, now())));
  await writeSession(c, { uid: user.id, flash: { type: 'ok', msg: 'Your menu is ready. Start by adding a category, like "Mains" or "Drinks".' } });
  return c.redirect('/admin');
});
app.get('/login', (c) => (c.get('user') ? c.redirect('/admin') : render(c, 'Log in · Outlive Food', site.login({}))));
app.post('/login', async (c) => {
  const b = await c.req.parseBody();
  const email = String(b.email || '').trim().toLowerCase();
  const key = `${c.req.header('cf-connecting-ip') || ''}|${email}`;
  if (throttled(key)) return render(c, 'Log in · Outlive Food', site.login({ email, error: 'Too many attempts. Try again in 15 minutes.' }), {}, 429);
  const user = await q.get(c, 'SELECT id, password_hash FROM users WHERE email = ?', email);
  if (!user || !(await verifyPassword(String(b.password || ''), user.password_hash))) {
    attempts.set(key, [...(attempts.get(key) || []), now()]);
    return render(c, 'Log in · Outlive Food', site.login({ email, error: 'Wrong email or password.' }), {}, 401);
  }
  await writeSession(c, { uid: user.id });
  return c.redirect('/admin');
});
app.post('/logout', (c) => {
  clearSession(c);
  return c.redirect('/');
});

// ---------- Guest menu ----------
async function loadMenu(c, venueId) {
  const [cats, items] = await Promise.all([
    q.all(c, 'SELECT * FROM categories WHERE venue_id = ? ORDER BY sort, id', venueId),
    q.all(c, 'SELECT * FROM items WHERE venue_id = ? ORDER BY sort, id', venueId),
  ]);
  return cats.map((cat) => ({ ...cat, items: items.filter((i) => i.category_id === cat.id) }));
}

async function serveMenu(c, venue, table) {
  const langs = L.venueLanguages(venue);
  const lang = langs.includes(c.req.query('lang')) ? c.req.query('lang') : langs[0];
  if (!c.req.query('preview') && !isBot(c.req.header('user-agent'))) {
    c.executionCtx.waitUntil(
      q.run(c, 'INSERT INTO scans (venue_id, table_id, lang, created_at) VALUES (?, ?, ?, ?)', venue.id, table ? table.id : null, lang, now()).catch(() => {})
    );
  }
  const categories = await loadMenu(c, venue.id);
  const tr = (obj, field) => {
    if (lang === 'en') return obj[field];
    const t = L.parseJSON(obj.translations, {});
    return (t[lang] && t[lang][field]) || obj[field];
  };
  c.header('Cache-Control', 'no-store');
  return c.html(
    guestMenu({
      v: venue,
      table,
      categories,
      lang,
      langs,
      tr,
      plan: L.planOf(venue),
      logoUrl: venue.logo_image_id ? `/img/${venue.logo_image_id}` : null,
      coverUrl: venue.cover_image_id ? `/img/${venue.cover_image_id}` : null,
      pathBase: c.req.path,
    })
  );
}

app.get('/t/:code', async (c) => {
  const table = await q.get(c, 'SELECT * FROM venue_tables WHERE code = ?', c.req.param('code').toLowerCase());
  if (!table) return c.notFound();
  const venue = await q.get(c, 'SELECT * FROM venues WHERE id = ?', table.venue_id);
  return venue ? serveMenu(c, venue, table) : c.notFound();
});
app.get('/m/:slug', async (c) => {
  const venue = await q.get(c, 'SELECT * FROM venues WHERE slug = ?', c.req.param('slug').toLowerCase());
  return venue ? serveMenu(c, venue, null) : c.notFound();
});
app.post('/api/view', async (c) => {
  let body = {};
  try {
    body = await c.req.json();
  } catch {}
  const v = Number(body.v);
  const i = Number(body.i);
  if (v && i && !isBot(c.req.header('user-agent'))) {
    c.executionCtx.waitUntil(
      q.run(c, 'INSERT INTO item_views (venue_id, item_id, created_at) SELECT venue_id, id, ? FROM items WHERE id = ? AND venue_id = ?', now(), i, v).catch(() => {})
    );
  }
  return c.body(null, 204);
});
// Guest feedback from the menu: 1-5 stars and an optional comment. No names or contact details.
const feedbackSeen = new Map(); // per-isolate: one rating per device per venue per hour
app.post('/api/feedback', async (c) => {
  let b = {};
  try {
    b = await c.req.json();
  } catch {}
  const v = Number(b.v);
  const rating = Math.round(Number(b.r));
  if (!v || !(rating >= 1 && rating <= 5) || isBot(c.req.header('user-agent'))) return c.json({ ok: false }, 400);
  const key = `${c.req.header('cf-connecting-ip') || ''}:${v}`;
  if (feedbackSeen.get(key) > now() - 3600000) return c.json({ ok: true });
  feedbackSeen.set(key, now());
  const t = b.t ? await q.get(c, 'SELECT id FROM venue_tables WHERE id = ? AND venue_id = ?', Number(b.t), v) : null;
  await q.run(c, 'INSERT INTO feedback (venue_id, table_id, rating, comment, lang, created_at) SELECT id, ?, ?, ?, ?, ? FROM venues WHERE id = ?',
    t ? t.id : null, rating, String(b.c || '').trim().slice(0, 1000) || null, L.LANGUAGES[b.l] ? b.l : null, now(), v);
  return c.json({ ok: true });
});
app.get('/img/:id', async (c) => {
  const cache = caches.default;
  const key = new Request(`${new URL(c.req.url).origin}/img/${Number(c.req.param('id'))}?v=2`); // v2: photos are now shrunk to WebP
  const hit = await cache.match(key);
  if (hit) return hit;
  const id = Number(c.req.param('id'));
  const img = await q.get(c, 'SELECT mime, data FROM images WHERE id = ?', id);
  if (!img) return c.notFound();
  let [mime, data] = [img.mime, new Uint8Array(img.data)];
  // Big photos (AI photos are ~600 KB) are shrunk once to a 900px WebP and saved back, so guests on mobile data load them fast.
  if (data.byteLength > 250 * 1024 && c.env.IMAGES) {
    try {
      const small = await shrinkImage(c.env, data);
      if (small && small.byteLength < data.byteLength) {
        [mime, data] = ['image/webp', small];
        c.executionCtx.waitUntil(q.run(c, 'UPDATE images SET mime = ?, data = ? WHERE id = ?', mime, data, id).catch(() => {}));
      }
    } catch (e) {
      console.error('shrink failed', e);
    }
  }
  const res = new Response(data, {
    headers: { 'content-type': mime, 'cache-control': 'public, max-age=31536000, immutable' },
  });
  c.executionCtx.waitUntil(cache.put(key, res.clone()));
  return res;
});

async function shrinkImage(env, bytes) {
  const out = await env.IMAGES.input(new Response(bytes).body).transform({ width: 900, fit: 'scale-down' }).output({ format: 'image/webp', quality: 80 });
  return new Uint8Array(await out.response().arrayBuffer());
}
async function storeAiImage(c, venueId, bytes) {
  let [mime, data] = ['image/jpeg', bytes];
  if (c.env.IMAGES) {
    try {
      [mime, data] = ['image/webp', await shrinkImage(c.env, bytes)];
    } catch (e) {
      console.error('shrink failed', e);
    }
  }
  return q.run(c, 'INSERT INTO images (venue_id, mime, data, created_at) VALUES (?, ?, ?, ?)', venueId, mime, data, now());
}

// ---------- Operator tools ----------
// Lets the team run AI enhancement for a venue (e.g. the demo menu) without anyone's password.
// Off unless a token is stored in the settings table under 'ops_token'; send it as the X-Ops-Token header.
async function opsAllowed(c) {
  const row = await q.get(c, "SELECT value FROM settings WHERE key = 'ops_token'");
  const given = c.req.header('x-ops-token') || '';
  if (!row || !row.value || row.value.length < 24 || given.length !== row.value.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ row.value.charCodeAt(i);
  return diff === 0;
}
app.post('/ops/items/:id/enhance', async (c) => {
  if (!(await opsAllowed(c))) return c.json({ ok: false }, 403);
  const item = await q.get(c, 'SELECT * FROM items WHERE id = ?', Number(c.req.param('id')));
  if (!item) return c.json({ ok: false }, 404);
  const v = await q.get(c, 'SELECT * FROM venues WHERE id = ?', item.venue_id);
  return runEnhance(c, v, item, await c.req.parseBody());
});

// ---------- Owner dashboard ----------
const admin = new Hono();
admin.use('*', async (c, next) => {
  if (!c.get('user')) return c.redirect('/login');
  if (!c.get('venue')) return c.text('No venue for this account.', 404);
  await next();
});
const V = (c) => c.get('venue');
const R = (c, title, active, body) => render(c, `${title} · Outlive Food`, body, { admin: true, active });

async function saveImage(c, file) {
  if (!file || typeof file === 'string' || !file.size) return null;
  if (!IMAGE_TYPES.includes(file.type)) throw new UserError('Please upload a JPG, PNG or WebP photo.');
  if (file.size > MAX_IMAGE) throw new UserError('That photo is too large. Try a smaller one.');
  const r = await q.run(c, 'INSERT INTO images (venue_id, mime, data, created_at) VALUES (?, ?, ?, ?)', V(c).id, file.type, await file.arrayBuffer(), now());
  return r.id;
}
class UserError extends Error {}

admin.get('/', async (c) => {
  const v = V(c);
  const [scans7, items, tables, cats] = await Promise.all([
    q.get(c, 'SELECT COUNT(*) AS n FROM scans WHERE venue_id = ? AND created_at >= ?', v.id, now() - 7 * 86400000),
    q.get(c, 'SELECT COUNT(*) AS n FROM items WHERE venue_id = ?', v.id),
    q.get(c, 'SELECT COUNT(*) AS n FROM venue_tables WHERE venue_id = ?', v.id),
    q.get(c, 'SELECT COUNT(*) AS n FROM categories WHERE venue_id = ?', v.id),
  ]);
  const steps = [
    { done: cats.n > 0 && items.n > 0, label: 'Add your menu', href: '/admin/menu' },
    { done: Boolean(v.logo_image_id && (v.hours || v.address)), label: 'Add your logo, hours and address', href: '/admin/venue' },
    { done: Boolean(v.google_review_url), label: 'Add your Google review link', href: '/admin/venue' },
    { done: L.venueLanguages(v).length > 1, label: 'Turn on Korean, Chinese, Japanese or Filipino', href: '/admin/venue#languages' },
    { done: tables.n > 0, label: 'Print your table QR codes', href: '/admin/tables' },
  ];
  return R(c, 'Dashboard', 'dashboard', A.dashboard({ v, base: baseUrl(c), scans7: scans7.n, items: items.n, tables: tables.n, steps }));
});

admin.get('/venue', (c) => R(c, 'Venue settings', 'venue', A.venueForm({ v: V(c), logoUrl: V(c).logo_image_id ? `/img/${V(c).logo_image_id}` : null, aiOn: workersAiOn(c.env) })));
admin.post('/venue', async (c) => {
  const v = V(c);
  const b = await c.req.parseBody({ all: true });
  const langs = [].concat(b.languages || []).filter((l) => L.LANGUAGES[l]);
  const uniq = ['en', ...new Set(langs.filter((l) => l !== 'en'))];
  let slug = L.slugify(b.slug || v.slug);
  let msg = { type: 'ok', msg: 'Saved.' };
  if (slug !== v.slug && (await q.get(c, 'SELECT id FROM venues WHERE slug = ? AND id <> ?', slug, v.id))) {
    msg = { type: 'error', msg: `The link /m/${slug} is taken, so your old link was kept.` };
    slug = v.slug;
  }
  const logoId = (await saveImage(c, b.logo)) || v.logo_image_id;
  const coverUp = await saveImage(c, b.cover);
  let [coverId, coverAi] = coverUp ? [coverUp, 0] : [v.cover_image_id, v.cover_ai];
  if (b.remove_cover) [coverId, coverAi] = [null, 0];
  await q.run(
    c,
    `UPDATE venues SET name = ?, slug = ?, venue_type = ?, tagline = ?, address = ?, map_url = ?, phone = ?, messenger = ?, viber = ?,
     instagram = ?, facebook = ?, google_review_url = ?, wifi_name = ?, wifi_password = ?, hours = ?, languages = ?, theme_color = ?, logo_image_id = ?, cover_image_id = ?, cover_ai = ?, announcement = ? WHERE id = ?`,
    String(b.name || v.name).trim().slice(0, 120) || v.name,
    slug,
    L.VENUE_TYPES.includes(b.venue_type) ? b.venue_type : v.venue_type,
    nul(b.tagline), nul(b.address), nul(L.safeUrl(b.map_url)), nul(b.phone), nul(L.safeUrl(b.messenger)), nul(b.viber),
    nul(L.safeUrl(b.instagram)), nul(L.safeUrl(b.facebook)), nul(L.safeUrl(b.google_review_url)), nul(b.wifi_name), nul(b.wifi_password),
    String(b.hours || '').slice(0, 1000),
    uniq.join(','),
    /^#[0-9a-f]{6}$/i.test(b.theme_color || '') ? b.theme_color : v.theme_color,
    logoId,
    coverId,
    coverAi,
    nul(String(b.announcement || '').trim().slice(0, 200)),
    v.id
  );
  await flash(c, msg.type, msg.msg);
  return c.redirect('/admin/venue');
});

admin.get('/menu', async (c) => R(c, 'Menu', 'menu', A.menuPage({ v: V(c), categories: await loadMenu(c, V(c).id), aiOn: aiEnabled(c.env) || workersAiOn(c.env), freeAi: workersAiOn(c.env) ? await usageToday(c.env) : null })));
admin.post('/categories', async (c) => {
  const b = await c.req.parseBody();
  const name = String(b.name || '').trim().slice(0, 120);
  if (name) {
    const max = await q.get(c, 'SELECT COALESCE(MAX(sort), 0) AS m FROM categories WHERE venue_id = ?', V(c).id);
    const r = await q.run(c, 'INSERT INTO categories (venue_id, name, sort) VALUES (?, ?, ?)', V(c).id, name, max.m + 1);
    return c.redirect('/admin/menu#cat-' + r.id);
  }
  return c.redirect('/admin/menu');
});
admin.post('/categories/:id', async (c) => {
  const b = await c.req.parseBody();
  const t = (s) => (L.hhmmToMin(s) === null ? null : s);
  await q.run(c, 'UPDATE categories SET name = ?, available_from = ?, available_to = ? WHERE id = ? AND venue_id = ?',
    String(b.name || '').trim().slice(0, 120) || 'Untitled', t(b.available_from), t(b.available_to), Number(c.req.param('id')), V(c).id);
  await flash(c, 'ok', 'Category saved.');
  return c.redirect('/admin/menu#cat-' + c.req.param('id'));
});
admin.post('/categories/:id/move', async (c) => {
  const b = await c.req.parseBody();
  const cats = await q.all(c, 'SELECT id FROM categories WHERE venue_id = ? ORDER BY sort, id', V(c).id);
  const i = cats.findIndex((x) => x.id === Number(c.req.param('id')));
  const j = b.dir === 'up' ? i - 1 : i + 1;
  if (i >= 0 && j >= 0 && j < cats.length) {
    [cats[i], cats[j]] = [cats[j], cats[i]];
    const stmt = c.env.DB.prepare('UPDATE categories SET sort = ? WHERE id = ?');
    await c.env.DB.batch(cats.map((x, k) => stmt.bind(k + 1, x.id)));
  }
  return c.redirect('/admin/menu#cat-' + c.req.param('id'));
});
admin.post('/categories/:id/delete', async (c) => {
  const id = Number(c.req.param('id'));
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM items WHERE category_id = ? AND venue_id = ?').bind(id, V(c).id),
    c.env.DB.prepare('DELETE FROM categories WHERE id = ? AND venue_id = ?').bind(id, V(c).id),
  ]);
  await flash(c, 'ok', 'Category deleted.');
  return c.redirect('/admin/menu');
});

async function itemPage(c, item) {
  const categories = await q.all(c, 'SELECT id, name FROM categories WHERE venue_id = ? ORDER BY sort, id', V(c).id);
  if (!categories.length) {
    await flash(c, 'error', 'Add a category first, like "Mains" or "Drinks".');
    return c.redirect('/admin/menu');
  }
  return R(c, item.id ? 'Edit item' : 'New item', 'menu', A.itemForm({ item, categories, langs: L.venueLanguages(V(c)) }));
}
function itemFields(b, v) {
  const translations = {};
  for (const l of L.venueLanguages(v)) {
    if (l === 'en') continue;
    const name = String(b[`name_${l}`] || '').trim();
    const description = String(b[`description_${l}`] || '').trim();
    if (name || description) translations[l] = { name, description };
  }
  return {
    name: String(b.name || '').trim().slice(0, 160) || 'Untitled',
    description: String(b.description || '').slice(0, 2000),
    price_cents: L.parsePeso(b.price),
    tags: [].concat(b.tags || []).filter((t) => L.TAGS[t]).join(','),
    sold_out: b.sold_out ? 1 : 0,
    translations: JSON.stringify(translations),
  };
}
// Guest details (taste, portion, story, pairs with, spice, allergens) edited on the item form.
function detailFields(b, old) {
  const d = L.parseJSON(old, {});
  for (const k of ['taste', 'portion', 'story', 'pairs_with']) d[k] = String(b[k] || '').trim().slice(0, k === 'story' ? 300 : 120);
  d.spice = Math.max(0, Math.min(3, Number(b.spice) || 0));
  d.allergens = [].concat(b.allergens || []).filter((a) => L.ALLERGENS.includes(a));
  return JSON.stringify(d);
}
// Keep translated detail fields when the form only edits name and description.
function mergeTranslations(newJson, oldJson) {
  const n = L.parseJSON(newJson, {});
  const o = L.parseJSON(oldJson, {});
  for (const l of Object.keys(n)) n[l] = { ...(o[l] || {}), ...n[l] };
  return JSON.stringify(n);
}
admin.get('/items/new', (c) => itemPage(c, { category_id: Number(c.req.query('category')) || null, tags: '', translations: '{}' }));
admin.post('/items', async (c) => {
  const v = V(c);
  const b = await c.req.parseBody({ all: true });
  const cat = await q.get(c, 'SELECT id FROM categories WHERE id = ? AND venue_id = ?', Number(b.category_id), v.id);
  if (!cat) return c.redirect('/admin/menu');
  const f = itemFields(b, v);
  const imageId = await saveImage(c, b.photo);
  const max = await q.get(c, 'SELECT COALESCE(MAX(sort), 0) AS m FROM items WHERE category_id = ?', cat.id);
  const r = await q.run(c,
    'INSERT INTO items (venue_id, category_id, name, description, price_cents, tags, sold_out, image_id, sort, translations, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    v.id, cat.id, f.name, f.description, f.price_cents, f.tags, f.sold_out, imageId, max.m + 1, f.translations, detailFields(b, null));
  await flash(c, 'ok', `Added ${f.name}.`);
  return c.redirect(b.again ? `/admin/items/new?category=${cat.id}` : `/admin/menu#item-${r.id}`);
});
admin.get('/items/:id', async (c) => {
  const item = await q.get(c, 'SELECT * FROM items WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), V(c).id);
  return item ? itemPage(c, item) : c.notFound();
});
admin.post('/items/:id', async (c) => {
  const v = V(c);
  const item = await q.get(c, 'SELECT * FROM items WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), v.id);
  if (!item) return c.notFound();
  const b = await c.req.parseBody({ all: true });
  const cat = await q.get(c, 'SELECT id FROM categories WHERE id = ? AND venue_id = ?', Number(b.category_id), v.id);
  const f = itemFields(b, v);
  const uploaded = await saveImage(c, b.photo);
  let imageId = uploaded || item.image_id;
  let imageAi = uploaded ? 0 : item.image_ai;
  if (b.remove_photo) [imageId, imageAi] = [null, 0];
  await q.run(c, 'UPDATE items SET category_id = ?, name = ?, description = ?, price_cents = ?, tags = ?, sold_out = ?, image_id = ?, image_ai = ?, translations = ?, details = ? WHERE id = ?',
    cat ? cat.id : item.category_id, f.name, f.description, f.price_cents, f.tags, f.sold_out, imageId, imageAi, mergeTranslations(f.translations, item.translations), detailFields(b, item.details), item.id);
  await flash(c, 'ok', `Saved ${f.name}.`);
  return c.redirect('/admin/menu#item-' + item.id);
});
admin.post('/items/:id/delete', async (c) => {
  await q.run(c, 'DELETE FROM items WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), V(c).id);
  await flash(c, 'ok', 'Item deleted.');
  return c.redirect('/admin/menu');
});
admin.post('/items/:id/soldout', async (c) => {
  const item = await q.get(c, 'SELECT id, sold_out FROM items WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), V(c).id);
  if (!item) return c.json({ ok: false }, 404);
  const next = item.sold_out ? 0 : 1;
  await q.run(c, 'UPDATE items SET sold_out = ? WHERE id = ?', next, item.id);
  return (c.req.header('accept') || '').includes('application/json') ? c.json({ ok: true, sold_out: next }) : c.redirect('/admin/menu#item-' + item.id);
});
admin.post('/items/:id/price', async (c) => {
  const b = await c.req.parseBody();
  await q.run(c, 'UPDATE items SET price_cents = ? WHERE id = ? AND venue_id = ?', L.parsePeso(b.price), Number(c.req.param('id')), V(c).id);
  return c.json({ ok: true });
});

// AI enhance (free Workers AI allowance): richer description, guest details, translations, and an
// illustrative photo when the owner hasn't uploaded one. Never replaces an owner's own photo.
const aiFail = (c, e) => {
  if (!(e instanceof AiLimitError)) console.error('ai failed', e);
  return c.json({ ok: false, limit: e instanceof AiLimitError, error: e instanceof AiLimitError ? e.message : 'The AI could not finish this one. Please try again.' }, e instanceof AiLimitError ? 429 : 502);
};
async function runEnhance(c, v, item, b) {
  const [category, others] = await Promise.all([
    q.get(c, 'SELECT name FROM categories WHERE id = ?', item.category_id),
    q.all(c, 'SELECT name FROM items WHERE venue_id = ? AND id != ? ORDER BY sort, id LIMIT 80', v.id, item.id),
  ]);
  const oldDetails = L.parseJSON(item.details, {});
  try {
    let out = null;
    if (b.text !== '0') {
      // Always write from the owner's own words, not from an earlier AI version.
      const source = { ...item, description: oldDetails.source_description || item.description };
      out = await enrichItem(c.env, { venue: v, item: source, category, others: others.map((o) => o.name), langs: L.venueLanguages(v) });
      const tr = L.parseJSON(item.translations, {});
      for (const [l, t] of Object.entries(out.translations)) tr[l] = { ...(tr[l] || {}), ...t };
      let tags = String(item.tags || '').split(',').filter(Boolean);
      if (out.details.spice >= 2 && !tags.includes('spicy')) tags.push('spicy');
      const details = { ...oldDetails, ...out.details, source_description: oldDetails.source_description || item.description || '' };
      await q.run(c, 'UPDATE items SET description = ?, details = ?, translations = ?, tags = ? WHERE id = ?',
        out.description, JSON.stringify(details), JSON.stringify(tr), tags.join(','), item.id);
    }
    let photo = false;
    if (b.photo !== '0' && (!item.image_id || item.image_ai) && workersAiOn(c.env)) {
      const bytes = await dishImage(c.env, { item: { ...item, description: out ? out.description : item.description }, prompt: out && out.imagePrompt });
      const img = await storeAiImage(c, v.id, bytes);
      await q.run(c, 'UPDATE items SET image_id = ?, image_ai = 1 WHERE id = ?', img.id, item.id);
      if (item.image_id && item.image_ai) await q.run(c, 'DELETE FROM images WHERE id = ? AND venue_id = ?', item.image_id, v.id);
      photo = img.id;
    }
    return c.json({ ok: true, id: item.id, writer: aiEnabled(c.env) ? 'claude' : 'workers-ai', description: out ? out.description : item.description, photo, usage: await usageToday(c.env) });
  } catch (e) {
    return aiFail(c, e);
  }
}
admin.post('/items/:id/enhance', async (c) => {
  if (!workersAiOn(c.env) && !aiEnabled(c.env)) return c.json({ ok: false, error: 'AI is not available.' }, 400);
  const v = V(c);
  const item = await q.get(c, 'SELECT * FROM items WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), v.id);
  if (!item) return c.json({ ok: false }, 404);
  return runEnhance(c, v, item, await c.req.parseBody());
});
admin.post('/venue/cover-ai', async (c) => {
  if (!workersAiOn(c.env)) return c.redirect('/admin/venue');
  const v = V(c);
  const dishes = await q.all(c, "SELECT name FROM items WHERE venue_id = ? ORDER BY (tags LIKE '%bestseller%') DESC, sort LIMIT 5", v.id);
  try {
    const bytes = await coverImage(c.env, { venue: v, dishes: dishes.map((d) => d.name) });
    const img = await storeAiImage(c, v.id, bytes);
    await q.run(c, 'UPDATE venues SET cover_image_id = ?, cover_ai = 1 WHERE id = ?', img.id, v.id);
    await flash(c, 'ok', 'New cover photo made. Not quite right? Generate again or upload your own.');
  } catch (e) {
    if (!(e instanceof AiLimitError)) console.error('cover failed', e);
    await flash(c, 'error', e instanceof AiLimitError ? e.message : 'Could not make a cover photo. Please try again.');
  }
  return c.redirect('/admin/venue#cover');
});

// Photo import and auto-translate (off unless AI_FEATURES=1 and ANTHROPIC_API_KEY are set)
admin.get('/import', (c) => R(c, 'Import menu', 'menu', A.importPage({ aiOn: aiEnabled(c.env) })));
admin.post('/import', async (c) => {
  if (!aiEnabled(c.env)) return R(c, 'Import menu', 'menu', A.importPage({ aiOn: false }));
  const b = await c.req.parseBody({ all: true });
  const files = [].concat(b.files || []).filter((f) => typeof f !== 'string' && f.size && [...IMAGE_TYPES, 'application/pdf'].includes(f.type)).slice(0, 6);
  if (!files.length) return R(c, 'Import menu', 'menu', A.importPage({ aiOn: true, error: 'Add at least one photo (JPG, PNG, WebP) or a PDF.' }));
  try {
    const result = await extractMenu(c.env, files);
    return R(c, 'Check your import', 'menu', A.importPage({ aiOn: true, result }));
  } catch (e) {
    console.error('import failed', e);
    return R(c, 'Import menu', 'menu', A.importPage({ aiOn: true, error: `Could not read that menu. Try a sharper, well-lit photo. (${e.message})` }));
  }
});
admin.post('/import/confirm', async (c) => {
  const v = V(c);
  const b = await c.req.parseBody({ all: true });
  const data = L.parseJSON(b.data, null);
  if (!data || !Array.isArray(data.categories)) return c.redirect('/admin/import');
  const keep = new Set([].concat(b.keep || []));
  const max = await q.get(c, 'SELECT COALESCE(MAX(sort), 0) AS m FROM categories WHERE venue_id = ?', v.id);
  let sort = max.m;
  let count = 0;
  for (const [ci, cat] of data.categories.entries()) {
    const items = (cat.items || []).filter((_, ii) => keep.has(`${ci}:${ii}`));
    if (!items.length) continue;
    const r = await q.run(c, 'INSERT INTO categories (venue_id, name, sort) VALUES (?, ?, ?)', v.id, String(cat.name || 'Menu').slice(0, 120), ++sort);
    const stmt = c.env.DB.prepare('INSERT INTO items (venue_id, category_id, name, description, price_cents, tags, sort, translations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    await c.env.DB.batch(items.map((it, ii) => stmt.bind(v.id, r.id, String(it.name || '').slice(0, 160), String(it.description || '').slice(0, 2000), Math.round(Number(it.price || 0) * 100), (it.tags || []).filter((t) => L.TAGS[t]).join(','), ii + 1, '{}')));
    count += items.length;
  }
  await flash(c, 'ok', `Imported ${count} items. Check the prices, then add photos to your bestsellers.`);
  return c.redirect('/admin/menu');
});
admin.post('/translate', async (c) => {
  const v = V(c);
  const langs = L.venueLanguages(v).filter((l) => l !== 'en');
  if (!(aiEnabled(c.env) || workersAiOn(c.env)) || !langs.length) {
    await flash(c, 'error', langs.length ? 'Auto-translate is not switched on yet.' : 'Turn on another language in Venue settings first.');
    return c.redirect('/admin/menu');
  }
  const cats = await q.all(c, 'SELECT * FROM categories WHERE venue_id = ?', v.id);
  const items = await q.all(c, 'SELECT * FROM items WHERE venue_id = ?', v.id);
  const entries = [...cats.map((x) => ({ key: `c${x.id}`, name: x.name, description: '' })), ...items.map((x) => ({ key: `i${x.id}`, name: x.name, description: x.description || '' }))];
  try {
    const out = aiEnabled(c.env) ? await translateEntries(c.env, entries, langs) : await translateEntriesFree(c.env, entries, langs);
    const merge = (row, key) => {
      const t = L.parseJSON(row.translations, {});
      for (const l of langs) if (out[l] && out[l][key]) t[l] = { ...(t[l] || {}), ...out[l][key] };
      return JSON.stringify(t);
    };
    await c.env.DB.batch([
      ...cats.map((x) => c.env.DB.prepare('UPDATE categories SET translations = ? WHERE id = ?').bind(merge(x, `c${x.id}`), x.id)),
      ...items.map((x) => c.env.DB.prepare('UPDATE items SET translations = ? WHERE id = ?').bind(merge(x, `i${x.id}`), x.id)),
    ]);
    await flash(c, 'ok', `Translated ${entries.length} entries. You can fix any wording on each item.`);
  } catch (e) {
    console.error('translate failed', e);
    await flash(c, 'error', 'Translation failed: ' + e.message);
  }
  return c.redirect('/admin/menu');
});

// Tables and QR codes
const qrSvg = (url) => QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
admin.get('/tables', async (c) => {
  const tables = await q.all(c, 'SELECT * FROM venue_tables WHERE venue_id = ? ORDER BY id', V(c).id);
  for (const t of tables) t.svg = await qrSvg(`${baseUrl(c)}/t/${t.code}`);
  return R(c, 'Tables & QR codes', 'tables', A.tablesPage({ v: V(c), tables, base: baseUrl(c), plan: L.planOf(V(c)) }));
});
admin.post('/tables', async (c) => {
  const v = V(c);
  const b = await c.req.parseBody();
  const count = (await q.get(c, 'SELECT COUNT(*) AS n FROM venue_tables WHERE venue_id = ?', v.id)).n;
  const max = L.planOf(v).maxTables;
  const want = Math.max(1, Math.min(100, Number(b.count) || 1));
  const n = Math.min(want, max - count);
  if (n <= 0) {
    await flash(c, 'error', `Your plan allows ${max} QR codes.`);
    return c.redirect('/admin/tables');
  }
  const prefix = String(b.prefix || 'Table').trim().slice(0, 40) || 'Table';
  const start = Number(b.start) || count + 1;
  const stmt = c.env.DB.prepare('INSERT INTO venue_tables (venue_id, code, label, created_at) VALUES (?, ?, ?, ?)');
  await c.env.DB.batch(Array.from({ length: n }, (_, i) => stmt.bind(v.id, L.tableCode(8), `${prefix} ${start + i}`, now())));
  await flash(c, 'ok', `Added ${n} QR code${n > 1 ? 's' : ''}.${n < want ? ` Your plan allows ${max}.` : ''}`);
  return c.redirect('/admin/tables');
});
admin.post('/tables/:id', async (c) => {
  const b = await c.req.parseBody();
  const label = String(b.label || '').trim().slice(0, 64);
  if (label) await q.run(c, 'UPDATE venue_tables SET label = ? WHERE id = ? AND venue_id = ?', label, Number(c.req.param('id')), V(c).id);
  return c.redirect('/admin/tables');
});
admin.post('/tables/:id/delete', async (c) => {
  await q.run(c, 'DELETE FROM venue_tables WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), V(c).id);
  await flash(c, 'ok', 'QR code removed. A printed copy of it will stop working.');
  return c.redirect('/admin/tables');
});
admin.get('/tables/:id/qr.svg', async (c) => {
  const t = await q.get(c, 'SELECT * FROM venue_tables WHERE id = ? AND venue_id = ?', Number(c.req.param('id')), V(c).id);
  if (!t) return c.notFound();
  const svg = await QRCode.toString(`${baseUrl(c)}/t/${t.code}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', width: 1000 });
  return c.body(svg, 200, {
    'content-type': 'image/svg+xml',
    'content-disposition': `attachment; filename="${L.slugify(V(c).name)}-${L.slugify(t.label)}.svg"`,
  });
});
admin.get('/print', async (c) => {
  const v = V(c);
  const cards = await q.all(c, 'SELECT * FROM venue_tables WHERE venue_id = ? ORDER BY id', v.id);
  for (const t of cards) t.svg = await qrSvg(`${baseUrl(c)}/t/${t.code}`);
  return c.html(A.printPage({ v, cards, layout: c.req.query('layout'), logoUrl: v.logo_image_id ? `/img/${v.logo_image_id}` : null }));
});

// Printable paper menu (A4) with the menu QR, for walk-ins, windows and guests who prefer paper.
admin.get('/print-menu', async (c) => {
  const v = V(c);
  const categories = (await loadMenu(c, v.id)).filter((x) => x.items.length);
  return c.html(A.printMenu({ v, categories, qr: await qrSvg(`${baseUrl(c)}/m/${v.slug}`), base: baseUrl(c), logoUrl: v.logo_image_id ? `/img/${v.logo_image_id}` : null }));
});

// Analytics (Philippine time)
admin.get('/analytics', async (c) => {
  const v = V(c);
  const days = [7, 30, 90].includes(Number(c.req.query('days'))) ? Number(c.req.query('days')) : 30;
  const since = now() - days * 86400000;
  const [fb, scans, tables, top] = await Promise.all([
    q.all(c, `SELECT f.rating, f.comment, f.lang, f.created_at, t.label FROM feedback f LEFT JOIN venue_tables t ON t.id = f.table_id
              WHERE f.venue_id = ? AND f.created_at >= ? ORDER BY f.created_at DESC LIMIT 200`, v.id, since),
    q.all(c, 'SELECT table_id, lang, created_at FROM scans WHERE venue_id = ? AND created_at >= ?', v.id, since),
    q.all(c, 'SELECT id, label FROM venue_tables WHERE venue_id = ?', v.id),
    q.all(c, `SELECT i.name AS name, COUNT(*) AS n FROM item_views iv JOIN items i ON i.id = iv.item_id
              WHERE iv.venue_id = ? AND iv.created_at >= ? GROUP BY i.id ORDER BY n DESC LIMIT 10`, v.id, since),
  ]);
  const byHour = Array(24).fill(0);
  const byDay = new Map();
  const byTable = new Map();
  const byLang = new Map();
  for (const s of scans) {
    const p = L.manilaParts(s.created_at);
    byHour[p.hour]++;
    byDay.set(p.date, (byDay.get(p.date) || 0) + 1);
    byTable.set(s.table_id || 0, (byTable.get(s.table_id || 0) || 0) + 1);
    if (s.lang) byLang.set(s.lang, (byLang.get(s.lang) || 0) + 1);
  }
  const names = new Map(tables.map((t) => [t.id, t.label]));
  const tableRows = [...byTable].map(([id, n]) => ({ label: id ? names.get(id) || 'Removed code' : 'Menu link (no table)', n })).sort((a, b) => b.n - a.n);
  const dayRows = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = L.manilaParts(now() - i * 86400000).date;
    dayRows.push({ date: d, n: byDay.get(d) || 0 });
  }
  return R(c, 'Analytics', 'analytics', A.analyticsPage({ days, fb, total: scans.length, tableRows, byHour, dayRows, top, langRows: [...byLang].sort((a, b) => b[1] - a[1]) }));
});

app.route('/admin', admin);

app.notFound((c) => render(c, 'Not found · Outlive Food', site.notFound(), {}, 404));
app.onError(async (err, c) => {
  if (err instanceof UserError) {
    await flash(c, 'error', err.message);
    return c.redirect(c.req.header('referer') || '/admin');
  }
  console.error(err);
  return c.text('Something went wrong. Please try again.', 500);
});

export default app;
