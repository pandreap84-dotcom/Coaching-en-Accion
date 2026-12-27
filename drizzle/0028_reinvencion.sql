CREATE TABLE IF NOT EXISTS reinvencion_rounds (
  session_id TEXT PRIMARY KEY REFERENCES sessions(id),
  access_code TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0,
  round INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  opened_at INTEGER,
  board TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reinvencion_own (
  session_id TEXT NOT NULL REFERENCES reinvencion_rounds(session_id),
  member_key TEXT NOT NULL,
  reflection TEXT NOT NULL DEFAULT '{}',
  shared TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, member_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reinvencion_notes (
  session_id TEXT NOT NULL REFERENCES reinvencion_rounds(session_id),
  note_id TEXT NOT NULL,
  phase TEXT NOT NULL CHECK (phase IN ('plan', 'do', 'check', 'act')),
  author_kind TEXT NOT NULL CHECK (author_kind IN ('coach', 'member')),
  author_key TEXT NOT NULL,
  author_name TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, note_id)
);
