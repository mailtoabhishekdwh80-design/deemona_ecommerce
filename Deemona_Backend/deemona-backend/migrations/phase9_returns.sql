-- Phase 9: returns, refunds and disputes.
-- Purely additive and safe to run more than once. Touches no existing table.
--
-- A return request covers whole order lines (an order item with all its quantity).
-- Flow:  requested -> approved -> received -> refunded
--        requested -> rejected -> (customer escalates) disputed -> approved | rejected_final
--        requested/approved -> cancelled (by the customer)
-- Refunds are RECORDED here; no money moves from this system (same as seller settlements).
--
-- Rollback (manual): DROP TABLE IF EXISTS return_events, return_items, return_requests CASCADE;

CREATE TABLE IF NOT EXISTS return_requests (
  returnid        SERIAL PRIMARY KEY,
  orderid         INT NOT NULL REFERENCES orders(orderid),
  customerid      INT NOT NULL REFERENCES customers(customerid),
  reason          VARCHAR(30) NOT NULL
                  CHECK (reason IN ('damaged','wrong_item','not_as_described','not_received','changed_mind','other')),
  description     TEXT,
  status          VARCHAR(20) NOT NULL DEFAULT 'requested'
                  CHECK (status IN ('requested','approved','rejected','disputed','rejected_final','received','refunded','cancelled')),
  refundamount    NUMERIC(12,2) CHECK (refundamount IS NULL OR refundamount >= 0),
  refundreference VARCHAR(100),
  restocked       BOOLEAN NOT NULL DEFAULT false,
  decisionnote    TEXT,
  decidedby       INT,
  createdat       TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat       TIMESTAMP NOT NULL DEFAULT NOW(),
  refundedat      TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_returns_status   ON return_requests (status, createdat DESC);
CREATE INDEX IF NOT EXISTS idx_returns_customer ON return_requests (customerid);
CREATE INDEX IF NOT EXISTS idx_returns_order    ON return_requests (orderid);

CREATE TABLE IF NOT EXISTS return_items (
  returnitemid SERIAL PRIMARY KEY,
  returnid     INT NOT NULL REFERENCES return_requests(returnid) ON DELETE CASCADE,
  orderitemid  INT NOT NULL REFERENCES orderitems(orderitemid),
  productid    INT NOT NULL REFERENCES products(productid),
  quantity     INT NOT NULL CHECK (quantity > 0),
  itemamount   NUMERIC(12,2) NOT NULL,          -- unit price x quantity, excluding GST and shipping
  UNIQUE (returnid, orderitemid)
);
CREATE INDEX IF NOT EXISTS idx_returnitems_orderitem ON return_items (orderitemid);

-- Status changes and the conversation between customer, seller and admin.
CREATE TABLE IF NOT EXISTS return_events (
  eventid    SERIAL PRIMARY KEY,
  returnid   INT NOT NULL REFERENCES return_requests(returnid) ON DELETE CASCADE,
  actortype  VARCHAR(10) NOT NULL CHECK (actortype IN ('customer','admin','seller','system')),
  actorid    INT,
  kind       VARCHAR(10) NOT NULL CHECK (kind IN ('status','message')),
  status     VARCHAR(20),
  message    TEXT,
  createdat  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_returnevents_return ON return_events (returnid, createdat);

SELECT 'Phase 9 returns migration complete' AS result;
