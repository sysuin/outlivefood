// End-to-end smoke test against a running dev server: `npm run dev` in one terminal, `npm test` in another.
// Set BASE to test another deployment, e.g. BASE=https://outlivefood.example.workers.dev npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let cookie = '';

async function req(path, { method = 'GET', form, json, headers = {}, raw } = {}) {
  const h = { origin: BASE, cookie, ...headers };
  let body;
  if (form instanceof FormData) body = form;
  else if (form) body = new URLSearchParams(form);
  else if (json) {
    body = JSON.stringify(json);
    h['content-type'] = 'application/json';
  }
  const res = await fetch(BASE + path, { method, body, headers: h, redirect: 'manual' });
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';');
    if (pair.startsWith('of_sess=')) cookie = pair.endsWith('=') ? '' : pair;
  }
  return raw ? res : { status: res.status, location: res.headers.get('location'), text: await res.text(), headers: res.headers };
}

const email = `owner${Date.now()}@example.com`;

test('marketing pages render', async () => {
  for (const p of ['/', '/features', '/pricing', '/demo', '/privacy', '/signup', '/login', '/robots.txt', '/sitemap.xml']) {
    const r = await req(p);
    assert.equal(r.status, 200, p);
  }
  const home = (await req('/')).text;
  assert.match(home, /Menus that outlive the paper/);
  assert.match(home, /free trial/i);
  assert.doesNotMatch(home, /pilot|Coming next/i);
  const pricing = (await req('/pricing')).text;
  assert.match(pricing, /14-day free trial/);
  assert.match(pricing, /Book a demo/);
  assert.doesNotMatch(pricing, /Coming soon|>Free</);
  const feats = (await req('/features')).text;
  assert.match(feats, /Most-viewed dishes/);
  assert.match(feats, /In development/);
  const old = await req('/pilot');
  assert.equal(old.status, 301);
  assert.equal(old.location, '/demo');
  assert.equal((await req('/nope')).status, 404);
});

test('demo menu renders in every language with translations', async () => {
  const en = await req('/m/demo?preview=1');
  assert.equal(en.status, 200);
  assert.match(en.text, /Chicken Adobo/);
  assert.match(en.text, /₱295/);
  const ko = await req('/m/demo?lang=ko&preview=1');
  assert.match(ko.text, /치킨 아도보/);
  const ja = await req('/t/demo1?lang=ja');
  assert.match(ja.text, /チキンアドボ/);
  assert.match(ja.text, /Table 1/);
});

test('cross-site posts are rejected', async () => {
  const r = await req('/demo', { method: 'POST', form: { name: 'x', email: 'x@y.z' }, headers: { origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
});

test('operator route is locked without a token', async () => {
  const r = await req('/ops/items/1/enhance', { method: 'POST', form: { photo: '0' } });
  assert.equal(r.status, 403);
  const r2 = await req('/ops/items/1/enhance', { method: 'POST', form: { photo: '0' }, headers: { 'x-ops-token': 'x'.repeat(32) } });
  assert.equal(r2.status, 403);
});

test('demo form saves a lead', async () => {
  const r = await req('/demo', { method: 'POST', form: { name: 'Ana', email: 'ana@example.com', venue_name: 'Cafe Ana', area: 'Salcedo' } });
  assert.equal(r.status, 200);
  assert.match(r.text, /Thanks/);
});

test('owner signs up, builds a menu, and a guest scans a table', async () => {
  let r = await req('/signup', { method: 'POST', form: { name: 'Ben', email, password: 'short', venue_name: 'Cafe Ben' } });
  assert.equal(r.status, 400);
  r = await req('/signup', { method: 'POST', form: { name: 'Ben', email, password: 'longpassword1', venue_name: 'Café Ben', venue_type: 'cafe' } });
  assert.equal(r.status, 302);
  assert.equal(r.location, '/admin');
  r = await req('/admin');
  assert.equal(r.status, 200);
  assert.match(r.text, /Café Ben/);
  assert.match(r.text, /Your menu is ready/);
  assert.match(r.text, /14 days left in your free trial/);

  r = await req('/admin/categories', { method: 'POST', form: { name: 'Coffee' } });
  assert.equal(r.status, 302);
  const catId = Number(r.location.split('#cat-')[1]);
  assert.ok(catId);

  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
  const fd = new FormData();
  fd.set('category_id', String(catId));
  fd.set('name', 'Spanish Latte');
  fd.set('price', '165');
  fd.set('description', 'Espresso, milk, condensed milk');
  fd.append('tags', 'bestseller');
  fd.set('taste', 'Creamy and gently sweet');
  fd.set('spice', '0');
  fd.append('allergens', 'dairy');
  fd.set('photo', new Blob([png], { type: 'image/png' }), 'latte.png');
  r = await req('/admin/items', { method: 'POST', form: fd });
  assert.equal(r.status, 302);
  const itemId = Number(r.location.split('#item-')[1]);
  assert.ok(itemId);

  r = await req('/admin/menu');
  assert.match(r.text, /Spanish Latte/);
  const img = r.text.match(/\/img\/(\d+)/);
  assert.ok(img, 'photo saved');
  const imgRes = await req(`/img/${img[1]}`, { raw: true });
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');

  r = await req(`/admin/items/${itemId}/price`, { method: 'POST', form: { price: '175.50' } });
  assert.equal(r.status, 200);
  r = await req(`/admin/items/${itemId}/soldout`, { method: 'POST', headers: { accept: 'application/json' } });
  assert.deepEqual(JSON.parse(r.text), { ok: true, sold_out: 1 });

  r = await req('/admin/tables');
  assert.equal(r.status, 200);
  const codes = [...r.text.matchAll(/\/t\/([a-z0-9]+)/g)].map((m) => m[1]);
  assert.ok(codes.length >= 5, 'five starter QR codes');
  assert.match(r.text, /<svg/);

  r = await req('/admin/tables', { method: 'POST', form: { count: '3', prefix: 'Patio', start: '1' } });
  r = await req('/admin/tables');
  assert.match(r.text, /Patio 3/);

  r = await req('/admin/print');
  assert.match(r.text, /Scan for the menu/);
  assert.match(r.text, /Café Ben/);

  // Guest scans table 1.
  const saved = cookie;
  cookie = '';
  r = await req(`/t/${codes[0]}`);
  assert.equal(r.status, 200);
  assert.match(r.text, /Spanish Latte/);
  assert.match(r.text, /₱175.50/);
  assert.match(r.text, /class="it so"/, 'sold out shows');
  assert.match(r.text, /Creamy and gently sweet/, 'guest details in the dish sheet');
  assert.match(r.text, /"al":\["Dairy"\]/);
  r = await req('/api/view', { method: 'POST', json: { v: 0, i: itemId } });
  assert.equal(r.status, 204);
  const venueId = Number(((await req(`/t/${codes[0]}?preview=1`)).text.match(/"v":(\d+),"tb"/) || [])[1]);
  r = await req('/api/view', { method: 'POST', json: { v: venueId, i: itemId } });
  assert.equal(r.status, 204);
  r = await req('/api/feedback', { method: 'POST', json: { v: venueId, t: 0, r: 5, c: 'Great latte', l: 'en' } });
  assert.equal(r.status, 200);
  r = await req('/api/feedback', { method: 'POST', json: { v: venueId, r: 9 } });
  assert.equal(r.status, 400);
  r = await req('/admin');
  assert.equal(r.status, 302, 'guest cannot open admin');
  cookie = saved;

  await new Promise((ok) => setTimeout(ok, 300));
  r = await req('/admin/analytics?days=7');
  assert.match(r.text, /1 menu opens/);
  assert.match(r.text, /Great latte/);
  r = await req('/admin/print-menu');
  assert.match(r.text, /Spanish Latte/);
  assert.match(r.text, /Spanish Latte/);

  // Venue settings and languages.
  const vf = new FormData();
  for (const [k, v] of Object.entries({ name: 'Café Ben', slug: 'cafe-ben', venue_type: 'cafe', theme_color: '#225588', hours: '7 AM – 9 PM', wifi_name: 'Ben', wifi_password: 'latte123', google_review_url: 'g.page/r/abc' })) vf.set(k, v);
  vf.append('languages', 'en');
  vf.append('languages', 'ko');
  r = await req('/admin/venue', { method: 'POST', form: vf });
  assert.equal(r.status, 302);
  r = await req('/m/cafe-ben?preview=1');
  assert.match(r.text, /latte123/);
  assert.match(r.text, /한국어/);
  assert.match(r.text, /https:\/\/g\.page\/r\/abc/);

  // Another owner cannot touch this item.
  await req('/logout', { method: 'POST' });
  await req('/signup', { method: 'POST', form: { email: `other${Date.now()}@example.com`, password: 'longpassword2', venue_name: 'Other' } });
  r = await req(`/admin/items/${itemId}`);
  assert.equal(r.status, 404);
  r = await req(`/admin/items/${itemId}/delete`, { method: 'POST' });
  await req('/logout', { method: 'POST' });

  // Log back in as the first owner; the item is still there.
  r = await req('/login', { method: 'POST', form: { email, password: 'wrong-password' } });
  assert.equal(r.status, 401);
  r = await req('/login', { method: 'POST', form: { email, password: 'longpassword1' } });
  assert.equal(r.status, 302);
  r = await req('/admin/menu');
  assert.match(r.text, /Spanish Latte/);
});
