CREATE TABLE IF NOT EXISTS rooms (
  session_id TEXT PRIMARY KEY REFERENCES sessions(id),
  extra_factors TEXT NOT NULL DEFAULT '[]'
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS room_entries (
  session_id TEXT NOT NULL,
  participant_key TEXT NOT NULL,
  ballot TEXT,
  cards TEXT NOT NULL DEFAULT '[]',
  PRIMARY KEY (session_id, participant_key),
  FOREIGN KEY (session_id, participant_key) REFERENCES participants(session_id, participant_key)
);
