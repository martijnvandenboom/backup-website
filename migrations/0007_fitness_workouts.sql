-- Fitness workout history for the bodyweight programme builder.
-- Apply to the PREVIEW D1 database first. Do not apply to production until reviewed.

CREATE TABLE IF NOT EXISTS fitness_workouts (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_minutes INTEGER NOT NULL,
  warmup_minutes INTEGER NOT NULL,
  cooldown_minutes INTEGER NOT NULL,
  completed_at INTEGER NOT NULL DEFAULT (unixepoch()),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_fitness_workouts_user_created
  ON fitness_workouts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS fitness_workout_exercises (
  id TEXT PRIMARY KEY NOT NULL,
  workout_id TEXT NOT NULL REFERENCES fitness_workouts(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  phase TEXT NOT NULL
    CHECK (phase IN ('warmup', 'main', 'cooldown')),
  step_index INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_fitness_workout_exercises_workout
  ON fitness_workout_exercises(workout_id, step_index);
