CREATE TABLE room_strength_profiles (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  participant_key TEXT NOT NULL,
  name TEXT NOT NULL,
  strengths TEXT NOT NULL,
  PRIMARY KEY (session_id, participant_key)
);
--> statement-breakpoint
INSERT INTO room_strength_profiles (session_id, participant_key, name, strengths)
SELECT p.session_id, p.participant_key, json_extract(p.response, '$.name'), json_extract(p.response, '$.strengths')
FROM participants p JOIN sessions s ON s.id = p.session_id
WHERE s.expected_count IS NOT NULL;
