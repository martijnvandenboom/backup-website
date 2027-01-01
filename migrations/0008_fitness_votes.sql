-- User votes on a possible $1/month paid tier for the fitness app.
-- Apply to the PREVIEW D1 database first. Do not apply to production until reviewed.

CREATE TABLE IF NOT EXISTS fitness_votes (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote TEXT NOT NULL CHECK (vote IN ('yes', 'no')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_fitness_votes_vote ON fitness_votes(vote);
