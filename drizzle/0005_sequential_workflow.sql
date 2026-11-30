CREATE TABLE IF NOT EXISTS room_results (
  session_id TEXT PRIMARY KEY REFERENCES sessions(id),
  sent_at INTEGER NOT NULL,
  payload TEXT NOT NULL,
  analysis TEXT NOT NULL DEFAULT '[]',
  analysis_version INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER
);
--> statement-breakpoint
INSERT OR IGNORE INTO sessions (id, coach_key, name, factors, coach_owned)
VALUES ('00000000000000000000000000000000', 'individual-intake', 'Evaluación individual sin código',
 '["Comunicación y resolución de conflictos","Trabajo en equipo","Liderazgo","Organización y proyección","Manejo del tiempo","Confianza","Propósito","Positividad"]', 1);
