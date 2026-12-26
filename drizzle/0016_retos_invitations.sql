ALTER TABLE team_challenges ADD COLUMN access_code TEXT;
--> statement-breakpoint
UPDATE team_challenges SET access_code = lower(hex(randomblob(8)));
--> statement-breakpoint
CREATE UNIQUE INDEX retos_access_code ON team_challenges(access_code);
--> statement-breakpoint
CREATE TABLE challenge_guests (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
--> statement-breakpoint
CREATE TABLE challenge_cards_new (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  area INTEGER NOT NULL,
  strength INTEGER,
  idea TEXT,
  PRIMARY KEY (session_id, participant_key, area)
);
--> statement-breakpoint
INSERT INTO challenge_cards_new SELECT session_id, participant_key, area, strength, idea FROM challenge_cards;
--> statement-breakpoint
DROP TABLE challenge_cards;
--> statement-breakpoint
ALTER TABLE challenge_cards_new RENAME TO challenge_cards;
--> statement-breakpoint
CREATE TABLE challenge_commitments_new (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  commitment TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
--> statement-breakpoint
INSERT INTO challenge_commitments_new SELECT session_id, participant_key, commitment FROM challenge_commitments;
--> statement-breakpoint
DROP TABLE challenge_commitments;
--> statement-breakpoint
ALTER TABLE challenge_commitments_new RENAME TO challenge_commitments;
