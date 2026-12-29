CREATE TABLE IF NOT EXISTS coaching_processes (
  id TEXT PRIMARY KEY,
  modality TEXT NOT NULL CHECK (modality IN ('vida', 'ejecutivo', 'equipos')),
  folio_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  doc_id TEXT NOT NULL DEFAULT '',
  nit_dv TEXT NOT NULL DEFAULT '',
  team_code TEXT NOT NULL DEFAULT '',
  cycle_label TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  leader_name TEXT NOT NULL DEFAULT '',
  team_id TEXT,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'activo' CHECK (status IN ('activo', 'pausado', 'cerrado', 'archivado', 'papelera')),
  stage_config_json TEXT NOT NULL DEFAULT '{}',
  timeline_json TEXT NOT NULL DEFAULT '[]',
  dossier_json TEXT NOT NULL DEFAULT '{}',
  archived_at INTEGER,
  trashed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS coaching_processes_mod_status_idx ON coaching_processes (modality, status, updated_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS process_session_links (
  process_id TEXT NOT NULL REFERENCES coaching_processes(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL CHECK (stage_key IN ('acercamiento', 'diagnostico', 'retos', 'reinvencion', 'logros', 'informe')),
  tool_key TEXT NOT NULL,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  access_code TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pendiente',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (tool_key, session_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS process_session_links_proc_idx ON process_session_links (process_id, stage_key, sort_order);
