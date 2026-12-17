-- Outlive Food schema (Cloudflare D1 / SQLite)

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE venues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  venue_type TEXT NOT NULL DEFAULT 'restaurant',
  tagline TEXT,
  address TEXT,
  map_url TEXT,
  phone TEXT,
  messenger TEXT,
  viber TEXT,
  instagram TEXT,
  facebook TEXT,
  google_review_url TEXT,
  wifi_name TEXT,
  wifi_password TEXT,
  hours TEXT,
  languages TEXT NOT NULL DEFAULT 'en',
  theme_color TEXT NOT NULL DEFAULT '#E4572E',
  logo_image_id INTEGER,
  plan TEXT NOT NULL DEFAULT 'pilot',
  plan_until INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_venues_user ON venues (user_id);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  available_from TEXT,
  available_to TEXT,
  translations TEXT
);
CREATE INDEX idx_categories_venue ON categories (venue_id);

CREATE TABLE items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '',
  sold_out INTEGER NOT NULL DEFAULT 0,
  image_id INTEGER,
  sort INTEGER NOT NULL DEFAULT 0,
  translations TEXT
);
CREATE INDEX idx_items_venue ON items (venue_id);
CREATE INDEX idx_items_category ON items (category_id);

-- Permanent QR codes: one row per table, room or spot. The code never changes.
CREATE TABLE venue_tables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_tables_venue ON venue_tables (venue_id);

-- Photos are resized in the browser (max ~1200px JPEG) and kept small enough for D1.
CREATE TABLE images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL,
  table_id INTEGER,
  lang TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_scans_venue_time ON scans (venue_id, created_at);

CREATE TABLE item_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_views_venue_time ON item_views (venue_id, created_at);

CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  phone TEXT,
  venue_name TEXT,
  area TEXT,
  message TEXT,
  created_at INTEGER NOT NULL
);
