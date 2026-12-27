CREATE TABLE IF NOT EXISTS life_goal_processes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS life_goals (
  id TEXT PRIMARY KEY,
  process_id TEXT NOT NULL REFERENCES life_goal_processes(id),
  position INTEGER NOT NULL,
  area TEXT NOT NULL,
  goal TEXT NOT NULL,
  indicator TEXT NOT NULL DEFAULT '',
  deadline TEXT NOT NULL DEFAULT '',
  actions TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'No iniciada'
);
