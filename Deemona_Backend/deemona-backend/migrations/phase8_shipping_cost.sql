-- phase8: record what the courier actually charged us per shipment, so reports can track
-- shipping charged to the customer vs shipping cost paid to the courier as separate figures.
-- Nullable on purpose: NULL = "not entered yet" (reports count these as missing, not as zero).
-- Idempotent. Rollback: ALTER TABLE shipping DROP COLUMN carriercost;
ALTER TABLE shipping ADD COLUMN IF NOT EXISTS carriercost NUMERIC(12,2) CHECK (carriercost IS NULL OR carriercost >= 0);
