CREATE TABLE IF NOT EXISTS logros_sessions (
  id TEXT PRIMARY KEY,
  access_code TEXT NOT NULL UNIQUE,
  organization TEXT NOT NULL DEFAULT '',
  team_name TEXT NOT NULL,
  coach_name TEXT NOT NULL DEFAULT '',
  leader_name TEXT NOT NULL DEFAULT '',
  session_date TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  archived INTEGER NOT NULL DEFAULT 0,
  closing TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS logros_members (
  session_id TEXT NOT NULL REFERENCES logros_sessions(id) ON DELETE CASCADE,
  member_key TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, member_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS logros_observations (
  session_id TEXT NOT NULL,
  member_key TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}',
  submitted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, member_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS logros_notes (
  session_id TEXT NOT NULL REFERENCES logros_sessions(id) ON DELETE CASCADE,
  note_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('repaso', 'individual', 'colectivo', 'vivencial')),
  author_name TEXT NOT NULL DEFAULT 'Coach',
  note TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, note_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS logros_observations_session_idx ON logros_observations (session_id, submitted_at);
