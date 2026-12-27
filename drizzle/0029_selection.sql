CREATE TABLE IF NOT EXISTS selection_processes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS selection_candidates (
  id TEXT PRIMARY KEY,
  process_id TEXT NOT NULL REFERENCES selection_processes(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS selection_submissions (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL UNIQUE REFERENCES selection_candidates(id),
  name TEXT NOT NULL,
  submitted_at INTEGER NOT NULL,
  edition TEXT NOT NULL,
  answers TEXT NOT NULL,
  counts TEXT NOT NULL
);
