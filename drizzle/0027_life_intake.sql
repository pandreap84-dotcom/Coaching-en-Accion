CREATE TABLE IF NOT EXISTS life_intake_processes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  email_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  agreement TEXT NOT NULL,
  diagnosis TEXT NOT NULL,
  participant_hash TEXT,
  revision INTEGER NOT NULL DEFAULT 0,
  agreement_step INTEGER NOT NULL DEFAULT 0,
  diagnosis_step INTEGER NOT NULL DEFAULT 0,
  agreement_updated_at INTEGER,
  diagnosis_updated_at INTEGER,
  agreement_at INTEGER,
  diagnosis_at INTEGER,
  coach_approved_at INTEGER,
  archived_at INTEGER
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS life_intake_documents (
  process_id TEXT NOT NULL REFERENCES life_intake_processes(id),
  kind TEXT NOT NULL CHECK (kind IN ('acuerdo', 'pre')),
  created_at INTEGER NOT NULL,
  snapshot TEXT NOT NULL,
  digest TEXT NOT NULL,
  pdf_base64 TEXT NOT NULL,
  PRIMARY KEY (process_id, kind)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS life_intake_agenda_history (
  process_id TEXT NOT NULL REFERENCES life_intake_processes(id),
  revision INTEGER NOT NULL,
  changed_at INTEGER NOT NULL,
  agenda TEXT NOT NULL,
  PRIMARY KEY (process_id, revision)
);
