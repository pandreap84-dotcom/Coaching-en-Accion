CREATE TABLE IF NOT EXISTS team_challenges (
  session_id TEXT PRIMARY KEY REFERENCES room_results(session_id) ON DELETE CASCADE,
  step INTEGER NOT NULL DEFAULT 1,
  focus TEXT,
  reason TEXT,
  action TEXT,
  goal TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS challenge_cards (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  area INTEGER NOT NULL,
  strength INTEGER,
  idea TEXT,
  PRIMARY KEY (session_id, participant_key, area),
  FOREIGN KEY (session_id, participant_key) REFERENCES participants(session_id, participant_key) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS challenge_commitments (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  commitment TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key),
  FOREIGN KEY (session_id, participant_key) REFERENCES participants(session_id, participant_key) ON DELETE CASCADE
);
