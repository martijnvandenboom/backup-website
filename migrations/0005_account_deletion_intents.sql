-- Short-lived, single-use intents for two-phase Firebase account deletion.
-- Apply to the PREVIEW D1 database only after explicit approval.
CREATE TABLE account_deletion_intents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  firebase_uid TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_account_deletion_intents_expiry
  ON account_deletion_intents(expires_at);
