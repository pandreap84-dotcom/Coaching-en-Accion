CREATE TABLE IF NOT EXISTS disc_teams (
  invitation_id TEXT PRIMARY KEY,
  team TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS diagnosis_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS diagnosis_responses (
  session_id TEXT NOT NULL REFERENCES diagnosis_sessions(id),
  participant_key TEXT NOT NULL,
  name TEXT NOT NULL,
  answers TEXT NOT NULL,
  submitted_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS room_factor_descriptions (
  session_id TEXT PRIMARY KEY,
  descriptions TEXT NOT NULL
);
