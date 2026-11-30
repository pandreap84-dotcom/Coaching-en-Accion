CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  coach_key TEXT NOT NULL,
  name TEXT NOT NULL,
  factors TEXT NOT NULL,
  group_result TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS participants (
  session_id TEXT NOT NULL REFERENCES sessions(id),
  participant_key TEXT NOT NULL,
  response TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
