CREATE TABLE IF NOT EXISTS coaching_teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  organization TEXT NOT NULL DEFAULT '',
  leader_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  members_json TEXT NOT NULL DEFAULT '[]',
  baseline_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS team_session_links (
  team_id TEXT NOT NULL REFERENCES coaching_teams(id) ON DELETE CASCADE,
  tool TEXT NOT NULL CHECK (tool IN ('rueda', 'diagnostico', 'adn', 'logros')),
  session_id TEXT NOT NULL,
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (tool, session_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS team_session_links_team_idx ON team_session_links (team_id, tool);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS logros_team_context (
  session_id TEXT PRIMARY KEY REFERENCES logros_sessions(id) ON DELETE CASCADE,
  team_id TEXT REFERENCES coaching_teams(id) ON DELETE SET NULL,
  wheel_baseline_json TEXT NOT NULL DEFAULT '[]',
  context_json TEXT NOT NULL DEFAULT '{}',
  board_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS logros_team_context_team_idx ON logros_team_context (team_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS logros_member_contributions (
  session_id TEXT NOT NULL REFERENCES logros_sessions(id) ON DELETE CASCADE,
  member_key TEXT NOT NULL,
  strengths_json TEXT NOT NULL DEFAULT '{}',
  wheel_scores_json TEXT NOT NULL DEFAULT '[]',
  saboteurs_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (session_id, member_key)
);
