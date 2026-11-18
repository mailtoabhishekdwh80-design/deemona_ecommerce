-- Phase 9j: token denylist. Logout writes the access token's id here and every request checks it, but the table was never created
-- in Postgres, so logging out did not actually revoke the access token (it stayed valid until it expired).
CREATE TABLE IF NOT EXISTS tokendenylist (
  jti       VARCHAR(100) PRIMARY KEY,
  expiresat TIMESTAMP NOT NULL,
  addedat   TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tokendenylist_expires ON tokendenylist (expiresat);
SELECT 'Phase 9j token denylist complete' AS result;
