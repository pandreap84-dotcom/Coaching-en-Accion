ALTER TABLE life_tree_sessions ADD COLUMN participant_key TEXT;
--> statement-breakpoint
ALTER TABLE life_tree_sessions ADD COLUMN updated_at INTEGER;
--> statement-breakpoint
ALTER TABLE life_tree_sessions ADD COLUMN stage TEXT NOT NULL DEFAULT 'roots';
--> statement-breakpoint
ALTER TABLE life_tree_sessions ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
