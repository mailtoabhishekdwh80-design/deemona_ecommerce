-- phase7: routes/auth.js sets RevokedAt when rotating/revoking refresh tokens; the column was missing,
-- so every token refresh failed with a 500 and sessions ended after the 15-minute access token expired.
-- Idempotent. Rollback: ALTER TABLE refreshtokens DROP COLUMN revokedat;
ALTER TABLE refreshtokens ADD COLUMN IF NOT EXISTS revokedat TIMESTAMP;
