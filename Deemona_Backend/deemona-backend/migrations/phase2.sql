-- Phase 2: comparison specs + activity tracking for recommendations
-- Safe to run more than once.

-- 1. Structured specifications for the comparison engine
ALTER TABLE products ADD COLUMN IF NOT EXISTS specs JSONB;

-- 2. What shoppers view / add to cart / buy (powers personalised recommendations)
CREATE TABLE IF NOT EXISTS product_events (
  eventid    BIGSERIAL PRIMARY KEY,
  productid  INT NOT NULL REFERENCES products(productid) ON DELETE CASCADE,
  customerid INT,                         -- set when signed in
  sessionid  VARCHAR(64),                 -- anonymous browser id
  eventtype  VARCHAR(16) NOT NULL CHECK (eventtype IN ('view', 'cart', 'purchase')),
  createdat  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_customer ON product_events (customerid, createdat DESC);
CREATE INDEX IF NOT EXISTS idx_events_session  ON product_events (sessionid, createdat DESC);
CREATE INDEX IF NOT EXISTS idx_events_product  ON product_events (productid);

SELECT 'Phase 2 migration complete' AS result;
