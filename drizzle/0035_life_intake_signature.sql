CREATE TABLE IF NOT EXISTS life_intake_verification_codes (
  id TEXT PRIMARY KEY,
  process_id TEXT NOT NULL REFERENCES life_intake_processes(id),
  revision INTEGER NOT NULL,
  code TEXT,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  revoked_at INTEGER,
  channel TEXT NOT NULL DEFAULT 'panel',
  requested_ip TEXT NOT NULL DEFAULT '',
  requested_user_agent TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS life_intake_verification_codes_process_idx
  ON life_intake_verification_codes (process_id, created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS life_intake_radicados (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  process_id TEXT NOT NULL REFERENCES life_intake_processes(id),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS life_intake_signatures (
  id TEXT PRIMARY KEY,
  process_id TEXT NOT NULL REFERENCES life_intake_processes(id),
  radicado TEXT NOT NULL UNIQUE,
  agreement_version TEXT NOT NULL,
  agreement_digest TEXT NOT NULL,
  agreement_snapshot TEXT NOT NULL,
  signature_data TEXT NOT NULL,
  signature_digest TEXT NOT NULL,
  accepted_terms INTEGER NOT NULL,
  accepted_electronic INTEGER NOT NULL,
  code_channel TEXT NOT NULL,
  code_requested_at INTEGER,
  code_verified_at INTEGER NOT NULL,
  signed_at INTEGER NOT NULL,
  ip TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  device TEXT NOT NULL,
  evidence TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  snapshot_digest TEXT NOT NULL,
  pdf_digest TEXT NOT NULL,
  pdf_base64 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'firmado' CHECK (status IN ('firmado', 'invalidado')),
  invalidated_at INTEGER,
  invalidated_reason TEXT
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS life_intake_signatures_process_idx
  ON life_intake_signatures (process_id, signed_at DESC);
