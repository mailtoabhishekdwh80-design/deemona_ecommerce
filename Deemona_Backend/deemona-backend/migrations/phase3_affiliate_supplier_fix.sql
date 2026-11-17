-- Phase 3: fix schema drift left over from the MySQL -> PostgreSQL migration.
-- Safe to run more than once (every statement is idempotent).
--
-- Context: routes/extras.js has working-looking Affiliate and Supplier
-- endpoints, but the tables/columns they query were only ever defined in
-- the old MySQL migration.sql and were never carried into postgres_schema.sql,
-- the schema this database actually runs. That makes those endpoints fail
-- with "relation/column does not exist" today. This migration brings the
-- live schema in line with what the existing route code expects, using
-- correct Postgres syntax (no AUTO_INCREMENT/ENUM/DATETIME/ON UPDATE, which
-- are MySQL-only and invalid here).

-- 1. Suppliers: add the columns routes/extras.js and routes/inventory.js
--    already query/update (CompanyName, ContactName, etc.) but which were
--    never added to the Postgres schema.
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS companyname  VARCHAR(200);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS contactname  VARCHAR(150);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS contactphone VARCHAR(30);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS gstnumber    VARCHAR(20);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS paymentterms VARCHAR(100);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS leadtimedays INT DEFAULT 7;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS notes        TEXT;

-- Backfill CompanyName for existing suppliers from the original Name column,
-- so the existing ORDER BY CompanyName endpoint doesn't show blanks for
-- every supplier that predates this migration.
UPDATE suppliers SET companyname = name WHERE companyname IS NULL;

-- 2. Affiliates + AffiliateConversions: these tables never existed in
--    Postgres at all. Created here with the same shape as the old MySQL
--    schema, translated to valid Postgres types/constraints.
CREATE TABLE IF NOT EXISTS affiliates (
  affiliateid    SERIAL PRIMARY KEY,
  affiliatename  VARCHAR(200) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  referralcode   VARCHAR(50)  NOT NULL UNIQUE,
  commissionrate NUMERIC(5,2)  NOT NULL DEFAULT 5.00,
  totalearnings  NUMERIC(12,2) NOT NULL DEFAULT 0,
  totalclicks    INT NOT NULL DEFAULT 0,
  status         VARCHAR(20) NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active','inactive','suspended')),
  createdat      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS affiliateconversions (
  conversionid     SERIAL PRIMARY KEY,
  affiliateid      INT NOT NULL REFERENCES affiliates(affiliateid) ON DELETE CASCADE,
  orderid          INT NOT NULL REFERENCES orders(orderid) ON DELETE CASCADE,
  commissionearned NUMERIC(10,2) NOT NULL,
  convertedat      TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (affiliateid, orderid)
);

CREATE INDEX IF NOT EXISTS idx_affconv_affiliate ON affiliateconversions (affiliateid);

SELECT 'Phase 3 affiliate/supplier fix complete' AS result;
