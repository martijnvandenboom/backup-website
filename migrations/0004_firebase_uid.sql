-- Firebase identity mapping for application profiles.
-- Apply to the PREVIEW D1 database only.
ALTER TABLE users ADD COLUMN firebase_uid TEXT;

CREATE UNIQUE INDEX idx_users_firebase_uid
  ON users(firebase_uid)
  WHERE firebase_uid IS NOT NULL;
