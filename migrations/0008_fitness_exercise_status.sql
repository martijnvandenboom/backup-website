-- Preserve whether each exercise in a workout was completed or skipped.
-- Apply to the development/Preview D1 database before deploying the matching API.
ALTER TABLE fitness_workout_exercises
  ADD COLUMN status TEXT NOT NULL DEFAULT 'completed'
  CHECK (status IN ('completed', 'skipped'));
