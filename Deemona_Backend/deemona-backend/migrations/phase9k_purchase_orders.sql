-- Phase 9k: purchase orders. The routes expect a PO number and receiving fields that the Postgres tables never had.
-- Additive and safe to run more than once. Existing rows get a number.
ALTER TABLE purchaseorders ADD COLUMN IF NOT EXISTS ponumber      VARCHAR(50);
ALTER TABLE purchaseorders ADD COLUMN IF NOT EXISTS receivedat    TIMESTAMP;
ALTER TABLE purchaseorders ADD COLUMN IF NOT EXISTS receivednotes TEXT;
UPDATE purchaseorders SET ponumber = 'PO-' || poid WHERE ponumber IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_purchaseorders_ponumber ON purchaseorders (ponumber);
SELECT 'Phase 9k purchase orders complete' AS result;
