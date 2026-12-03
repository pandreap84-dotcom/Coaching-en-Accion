CREATE TABLE IF NOT EXISTS adn_games (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phase TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS adn_people (
  game TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  secret TEXT NOT NULL,
  strengths TEXT,
  guesses TEXT,
  PRIMARY KEY (game, id),
  FOREIGN KEY (game) REFERENCES adn_games(id)
);
