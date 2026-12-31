CREATE TABLE IF NOT EXISTS album_suenos_sessions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  year INTEGER NOT NULL,
  access_code TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS album_suenos_entries (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES album_suenos_sessions(id) ON DELETE CASCADE,
  entry_code TEXT NOT NULL UNIQUE,
  participant_key TEXT NOT NULL,
  participant_name TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS album_suenos_entries_session_idx
  ON album_suenos_entries (session_id, updated_at DESC);
