-- Phase 4 (Slice 1): seller marketplace foundation.
-- Purely additive and safe to run more than once. Touches no existing
-- customer/order/payment table except ONE nullable column on products
-- (sellerid) so approved seller listings can be traced back to their seller.
-- Everything is gated in code by FEATURE_SELLERS=true; with the flag off the
-- seller routes return 404 and nothing here is reachable.
--
-- Rollback (manual, only if no seller data you want to keep):
--   DROP TABLE IF EXISTS seller_settlements, seller_ledger, commission_rules,
--     seller_products, seller_kyc_documents, sellers CASCADE;
--   ALTER TABLE products DROP COLUMN IF EXISTS sellerid;

CREATE TABLE IF NOT EXISTS sellers (
  sellerid        SERIAL PRIMARY KEY,
  businessname    VARCHAR(200) NOT NULL,
  contactname     VARCHAR(150) NOT NULL,
  email           VARCHAR(255) NOT NULL UNIQUE,
  phone           VARCHAR(20),
  passwordhash    VARCHAR(255) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','under_review','active','suspended','rejected')),
  statusreason    TEXT,
  gstnumber       VARCHAR(20),
  pannumber       VARCHAR(20),
  address         TEXT,
  city            VARCHAR(100),
  state           VARCHAR(100),
  pincode         VARCHAR(10),
  -- Payout details are deliberately minimal: no full bank account number is
  -- stored here. Capture that through a payout provider (e.g. RazorpayX)
  -- when settlements are automated.
  beneficiaryname VARCHAR(200),
  bankaccountlast4 VARCHAR(4),
  ifsc            VARCHAR(15),
  commissionrate  NUMERIC(5,2),           -- optional per-seller override
  createdat       TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_kyc_documents (
  docid        SERIAL PRIMARY KEY,
  sellerid     INT NOT NULL REFERENCES sellers(sellerid) ON DELETE CASCADE,
  doctype      VARCHAR(30) NOT NULL
               CHECK (doctype IN ('pan','gst_certificate','business_registration','bank_proof','address_proof','brand_authorization')),
  docurl       TEXT NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'submitted'
               CHECK (status IN ('submitted','approved','rejected')),
  reviewnote   TEXT,
  reviewedby   INT,
  reviewedat   TIMESTAMP,
  createdat    TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_kyc_seller ON seller_kyc_documents (sellerid);

ALTER TABLE products ADD COLUMN IF NOT EXISTS sellerid INT REFERENCES sellers(sellerid);
CREATE INDEX IF NOT EXISTS idx_products_seller ON products (sellerid);

CREATE TABLE IF NOT EXISTS seller_products (
  sellerproductid SERIAL PRIMARY KEY,
  sellerid        INT NOT NULL REFERENCES sellers(sellerid) ON DELETE CASCADE,
  name            VARCHAR(500) NOT NULL,
  description     TEXT,
  sku             VARCHAR(100),
  brand           VARCHAR(200),
  categoryid      INT REFERENCES categories(categoryid),
  price           NUMERIC(12,2) NOT NULL,
  mrp             NUMERIC(12,2),
  stockquantity   INT NOT NULL DEFAULT 0,
  imageurls       TEXT DEFAULT '[]',
  approvalstatus  VARCHAR(20) NOT NULL DEFAULT 'draft'
                  CHECK (approvalstatus IN ('draft','pending','approved','rejected')),
  rejectionreason TEXT,
  productid       INT REFERENCES products(productid),   -- set once approved & published
  createdat       TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat       TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (sellerid, sku)
);
CREATE INDEX IF NOT EXISTS idx_sellerproducts_status ON seller_products (approvalstatus);

-- Commission resolution order: seller override > category rule > platform
-- default (categoryid NULL and sellerid NULL). There is intentionally NO
-- built-in default rate: until an admin sets one, ledger entries are
-- recorded as 'unrated' rather than silently assuming a percentage.
CREATE TABLE IF NOT EXISTS commission_rules (
  ruleid        SERIAL PRIMARY KEY,
  categoryid    INT REFERENCES categories(categoryid),
  sellerid      INT REFERENCES sellers(sellerid),
  ratepercent   NUMERIC(5,2) NOT NULL CHECK (ratepercent >= 0 AND ratepercent <= 100),
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  createdat     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_settlements (
  settlementid     SERIAL PRIMARY KEY,
  sellerid         INT NOT NULL REFERENCES sellers(sellerid),
  periodstart      DATE NOT NULL,
  periodend        DATE NOT NULL,
  grossamount      NUMERIC(12,2) NOT NULL DEFAULT 0,
  commissionamount NUMERIC(12,2) NOT NULL DEFAULT 0,
  netamount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  status           VARCHAR(20) NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft','approved','paid','cancelled')),
  payoutreference  VARCHAR(100),
  notes            TEXT,
  createdby        INT,
  createdat        TIMESTAMP NOT NULL DEFAULT NOW(),
  paidat           TIMESTAMP
);

CREATE TABLE IF NOT EXISTS seller_ledger (
  entryid          SERIAL PRIMARY KEY,
  sellerid         INT NOT NULL REFERENCES sellers(sellerid),
  orderid          INT NOT NULL REFERENCES orders(orderid),
  orderitemid      INT NOT NULL REFERENCES orderitems(orderitemid),
  productid        INT NOT NULL REFERENCES products(productid),
  grossamount      NUMERIC(12,2) NOT NULL,
  commissionrate   NUMERIC(5,2),
  commissionamount NUMERIC(12,2) NOT NULL DEFAULT 0,
  sellernet        NUMERIC(12,2) NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'available'
                   CHECK (status IN ('available','unrated','settled','reversed')),
  settlementid     INT REFERENCES seller_settlements(settlementid),
  createdat        TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (orderitemid)
);
CREATE INDEX IF NOT EXISTS idx_ledger_seller ON seller_ledger (sellerid, status);

SELECT 'Phase 4 sellers migration complete' AS result;
