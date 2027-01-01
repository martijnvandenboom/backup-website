-- Store the signed-in user's preferred site language.
-- Apply to the PREVIEW D1 database first; do not apply to Production without approval.
ALTER TABLE users ADD COLUMN preferred_language TEXT
  CHECK (preferred_language IS NULL OR preferred_language IN ('en', 'nl'));
