

const LANGUAGES = {
  en: { label: 'English', native: 'English' },
  fil: { label: 'Filipino', native: 'Filipino' },
  ko: { label: 'Korean', native: '한국어' },
  zh: { label: 'Chinese', native: '中文' },
  ja: { label: 'Japanese', native: '日本語' },
};

const TAGS = {
  bestseller: { label: 'Bestseller', icon: '★' },
  spicy: { label: 'Spicy', icon: '🌶' },
  vegetarian: { label: 'Vegetarian', icon: 'V' },
  vegan: { label: 'Vegan', icon: 'VG' },
  'gluten-free': { label: 'Gluten-free', icon: 'GF' },
  halal: { label: 'Halal', icon: 'H' },
  'contains-nuts': { label: 'Contains nuts', icon: 'N' },
  seafood: { label: 'Seafood', icon: 'S' },
};

// Draft peso plans from the strategy doc. Every new venue starts on a free trial with Menu-plan features.
const TRIAL_DAYS = 14;
const PLANS = {
  trial: { name: 'Free trial', price: 0, maxTables: 60, languages: 5, branding: true },
  menu: { name: 'Menu', price: 499, maxTables: 500, languages: 5, branding: false },
  orderpay: { name: 'Order and Pay', price: 1299, maxTables: 500, languages: 5, branding: false },
  multi: { name: 'Resort / Multi-outlet', price: 3499, maxTables: 2000, languages: 5, branding: false },
};

const ALLERGENS = ['gluten', 'dairy', 'egg', 'peanuts', 'tree-nuts', 'soy', 'fish', 'shellfish', 'sesame'];

const VENUE_TYPES = ['restaurant', 'cafe', 'bar', 'hotel', 'resort', 'food park'];

function planOf(venue) {
  return PLANS[venue && venue.plan] || PLANS.trial;
}

function formatPeso(cents) {
  const n = Number(cents || 0) / 100;
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

function parsePeso(str) {
  const n = Number(String(str || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'venue';
}

// Short, unambiguous code for a permanent table QR (no 0/O/1/l/I).
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
function tableCode(len = 7) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return s;
}

// Current time in the Philippines (UTC+8, no DST).
const MANILA_OFFSET_MS = 8 * 3600 * 1000;
function manilaParts(ts = Date.now()) {
  const d = new Date(ts + MANILA_OFFSET_MS);
  return {
    date: d.toISOString().slice(0, 10),
    hour: d.getUTCHours(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

function hhmmToMin(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

// Is a timed category (e.g. breakfast 07:00-11:00) available now? Handles windows past midnight.
function isAvailableNow(cat, ts = Date.now()) {
  const from = hhmmToMin(cat.available_from);
  const to = hhmmToMin(cat.available_to);
  if (from === null || to === null) return true;
  const now = manilaParts(ts).minutes;
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

function fmtTime(s) {
  const m = hhmmToMin(s);
  if (m === null) return '';
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}${min ? ':' + String(min).padStart(2, '0') : ''} ${ampm}`;
}

function parseJSON(s, fallback) {
  try {
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
}

function venueLanguages(venue) {
  const langs = String(venue.languages || 'en')
    .split(',')
    .map((l) => l.trim())
    .filter((l) => LANGUAGES[l]);
  if (!langs.includes('en')) langs.unshift('en');
  return langs.slice(0, planOf(venue).languages);
}

function safeUrl(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return 'https://' + s;
  return '';
}

export {
  LANGUAGES,
  TAGS,
  PLANS,
  TRIAL_DAYS,
  VENUE_TYPES,
  ALLERGENS,
  planOf,
  formatPeso,
  parsePeso,
  slugify,
  tableCode,
  manilaParts,
  isAvailableNow,
  fmtTime,
  hhmmToMin,
  parseJSON,
  venueLanguages,
  safeUrl,
};
