CREATE TABLE IF NOT EXISTS disc_submissions (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  submitted_at INTEGER NOT NULL,
  edition TEXT NOT NULL,
  answers TEXT NOT NULL,
  counts TEXT NOT NULL
);
