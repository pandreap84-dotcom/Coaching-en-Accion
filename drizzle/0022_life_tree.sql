CREATE TABLE IF NOT EXISTS life_tree_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  participant TEXT,
  submitted_at INTEGER,
  payload TEXT
);
