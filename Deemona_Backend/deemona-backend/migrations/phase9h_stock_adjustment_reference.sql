-- Phase 9h: stock adjustments record an optional reference (e.g. a PO or stock-take number). The code writes it; the table lacked it.
ALTER TABLE stockadjustments ADD COLUMN IF NOT EXISTS reference VARCHAR(100);
SELECT 'Phase 9h stock adjustment reference complete' AS result;
