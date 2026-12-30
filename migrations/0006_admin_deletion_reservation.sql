-- Permit only one pending administrator self-deletion at a time.
-- Apply to Preview D1 before deploying the matching Pages Functions.
ALTER TABLE account_deletion_intents
  ADD COLUMN admin_lock INTEGER NOT NULL DEFAULT 0
  CHECK (admin_lock IN (0, 1));

CREATE UNIQUE INDEX idx_one_pending_admin_deletion
  ON account_deletion_intents(admin_lock)
  WHERE admin_lock = 1 AND consumed_at IS NULL;
