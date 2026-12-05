CREATE TABLE retos_roster (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  member_key TEXT NOT NULL,
  number INTEGER NOT NULL,
  PRIMARY KEY (session_id, member_key),
  UNIQUE (session_id, number)
);
--> statement-breakpoint
INSERT INTO retos_roster (session_id, member_key, number)
SELECT session_id, participant_key, row_number() OVER (PARTITION BY session_id ORDER BY rowid)
FROM participants WHERE session_id <> '00000000000000000000000000000000';
--> statement-breakpoint
CREATE TRIGGER assign_retos_number AFTER INSERT ON participants
WHEN NEW.session_id <> '00000000000000000000000000000000'
BEGIN
  INSERT INTO retos_roster (session_id, member_key, number)
  SELECT NEW.session_id, NEW.participant_key, COALESCE(MAX(number), 0) + 1
  FROM retos_roster WHERE session_id = NEW.session_id
  ON CONFLICT(session_id, member_key) DO NOTHING;
END;
--> statement-breakpoint
CREATE TABLE retos_access_requests (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  browser_key TEXT NOT NULL,
  name TEXT NOT NULL,
  member_key TEXT,
  denied INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session_id, browser_key)
);
--> statement-breakpoint
INSERT INTO retos_access_requests (session_id, browser_key, name)
SELECT session_id, participant_key, name FROM challenge_guests;
--> statement-breakpoint
ALTER TABLE challenge_guests ADD COLUMN strengths TEXT;
--> statement-breakpoint
ALTER TABLE challenge_cards ADD COLUMN contribution TEXT;
--> statement-breakpoint
ALTER TABLE challenge_cards ADD COLUMN audio TEXT;
