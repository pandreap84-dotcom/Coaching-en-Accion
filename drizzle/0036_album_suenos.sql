CREATE TABLE IF NOT EXISTS album_suenos_albums (
  id TEXT PRIMARY KEY,
  access_code TEXT NOT NULL UNIQUE,
  participant_key TEXT NOT NULL,
  participant_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS album_suenos_years (
  id TEXT PRIMARY KEY,
  album_id TEXT NOT NULL REFERENCES album_suenos_albums(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  year_code TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER,
  UNIQUE (album_id, year)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS album_suenos_years_album_idx
  ON album_suenos_years (album_id, year);
