-- Guest feedback and a specials/announcement banner on the menu.
ALTER TABLE venues ADD COLUMN announcement TEXT;
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL,
  table_id INTEGER,
  rating INTEGER NOT NULL,
  comment TEXT,
  lang TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_venue ON feedback (venue_id, created_at);
