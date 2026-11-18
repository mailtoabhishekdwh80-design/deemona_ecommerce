-- Phase 9e: audit table for manual loyalty-point adjustments (PATCH /api/customers/:id/loyalty). Safe to run more than once.
CREATE TABLE IF NOT EXISTS loyaltyadjustments (
  adjustmentid SERIAL PRIMARY KEY,
  customerid   INT NOT NULL REFERENCES customers(customerid) ON DELETE CASCADE,
  adjustment   INT NOT NULL,
  reason       TEXT,
  adjustedby   VARCHAR(100),
  adjustedat   TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_loyaltyadj_customer ON loyaltyadjustments (customerid);
SELECT 'Phase 9e loyalty adjustments complete' AS result;
