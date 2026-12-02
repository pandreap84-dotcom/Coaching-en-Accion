CREATE TABLE IF NOT EXISTS coach_account (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS coach_logins (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS coach_login_attempts (
  bucket TEXT PRIMARY KEY,
  starts_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
--> statement-breakpoint
ALTER TABLE sessions ADD COLUMN archived_at INTEGER;
--> statement-breakpoint
ALTER TABLE sessions ADD COLUMN previous_id TEXT REFERENCES sessions(id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS session_previous_id ON sessions(previous_id);
