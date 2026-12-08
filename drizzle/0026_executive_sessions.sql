CREATE TABLE IF NOT EXISTS executive_communication_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  participant TEXT,
  submitted_at INTEGER,
  payload TEXT,
  participant_key TEXT,
  updated_at INTEGER,
  stage TEXT,
  revision INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS executive_leadership_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  participant TEXT,
  submitted_at INTEGER,
  payload TEXT,
  participant_key TEXT,
  updated_at INTEGER,
  stage TEXT,
  revision INTEGER NOT NULL DEFAULT 0
);
