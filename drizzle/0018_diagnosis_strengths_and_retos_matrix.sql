ALTER TABLE diagnosis_responses ADD COLUMN strengths TEXT;
--> statement-breakpoint
ALTER TABLE team_challenges ADD COLUMN matrix TEXT;
--> statement-breakpoint
ALTER TABLE retos_access_requests ADD COLUMN attempt INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
CREATE TABLE challenge_matrix_notes (
  session_id TEXT NOT NULL REFERENCES team_challenges(session_id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  notes TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key),
  FOREIGN KEY (session_id, participant_key) REFERENCES retos_roster(session_id, member_key) ON DELETE CASCADE
);
