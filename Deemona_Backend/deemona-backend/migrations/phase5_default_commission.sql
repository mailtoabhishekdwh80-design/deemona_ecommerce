-- Phase 5: set the platform default seller commission to 12% (owner decision).
-- Idempotent: only inserts if no active platform-wide default rule exists, so
-- re-running never overrides a rate changed later via
-- POST /api/sellers/admin/commission-rules. Applies to FUTURE ledger entries
-- only; entries already posted keep the rate they were posted with.
INSERT INTO commission_rules (categoryid, sellerid, ratepercent)
SELECT NULL, NULL, 12.00
WHERE NOT EXISTS (
  SELECT 1 FROM commission_rules WHERE active AND categoryid IS NULL AND sellerid IS NULL
);

SELECT 'Phase 5 default commission complete' AS result;
