CREATE TABLE IF NOT EXISTS response_revisions (
  session_id TEXT NOT NULL REFERENCES sessions(id),
  participant_key TEXT NOT NULL,
  revision TEXT NOT NULL,
  removed INTEGER NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS room_team_cards (
  session_id TEXT NOT NULL REFERENCES sessions(id),
  factor TEXT NOT NULL,
  strength INTEGER NOT NULL,
  use TEXT NOT NULL,
  PRIMARY KEY (session_id, factor, strength, use)
);
