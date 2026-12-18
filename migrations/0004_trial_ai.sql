-- Free trial replaces the free plan and the pilot; AI-enriched dish details and photos.
ALTER TABLE items ADD COLUMN details TEXT;          -- JSON: {taste, pairs_with, allergens[], spice 0-3, portion, story}
ALTER TABLE items ADD COLUMN image_ai INTEGER NOT NULL DEFAULT 0; -- 1 = illustrative AI photo
ALTER TABLE venues ADD COLUMN cover_image_id INTEGER;
ALTER TABLE venues ADD COLUMN cover_ai INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS ai_usage (day TEXT PRIMARY KEY, neurons INTEGER NOT NULL DEFAULT 0);
UPDATE venues SET plan = 'trial' WHERE plan IN ('pilot', 'free');
