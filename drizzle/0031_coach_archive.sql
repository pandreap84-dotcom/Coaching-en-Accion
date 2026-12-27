CREATE TABLE IF NOT EXISTS coach_archive_documents (
  id TEXT PRIMARY KEY,
  collection TEXT NOT NULL,
  doc_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'document',
  fidelity TEXT NOT NULL DEFAULT '',
  preview_markdown TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS coach_archive_files (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES coach_archive_documents(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE (document_id, file_name)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS coach_archive_file_chunks (
  file_id TEXT NOT NULL REFERENCES coach_archive_files(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
  body_base64 TEXT NOT NULL CHECK (length(body_base64) > 0),
  PRIMARY KEY (file_id, chunk_index)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS coach_archive_files_document_idx ON coach_archive_files(document_id, sort_order);
