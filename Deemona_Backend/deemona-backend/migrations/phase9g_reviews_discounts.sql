-- Phase 9g: make reviews, review votes and coupons match what the code reads and writes.
-- The live database may have either the original Postgres layout (body/isverified/isapproved/helpfulcount/createdat)
-- or the MySQL-era layout (comment/reviewdate/...). This adds whatever is missing and copies old values across.
-- Additive and safe to run more than once. Nothing is dropped.

-- ── Reviews ───────────────────────────────────────────────
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS comment          TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS reviewdate       TIMESTAMP DEFAULT NOW();
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS verifiedpurchase BOOLEAN DEFAULT FALSE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS helpfulvotes     INT DEFAULT 0;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS moderationstatus VARCHAR(20) DEFAULT 'approved';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS reply            TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS replydate        TIMESTAMP;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reviews' AND column_name='body') THEN
    UPDATE reviews SET comment = body WHERE comment IS NULL AND body IS NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reviews' AND column_name='createdat') THEN
    UPDATE reviews SET reviewdate = createdat WHERE createdat IS NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reviews' AND column_name='isverified') THEN
    UPDATE reviews SET verifiedpurchase = isverified WHERE isverified IS NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reviews' AND column_name='helpfulcount') THEN
    UPDATE reviews SET helpfulvotes = helpfulcount WHERE helpfulcount IS NOT NULL AND COALESCE(helpfulvotes,0)=0;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='reviews' AND column_name='isapproved') THEN
    UPDATE reviews SET moderationstatus = CASE WHEN isapproved THEN 'approved' ELSE 'pending' END WHERE moderationstatus IS NULL OR moderationstatus='approved';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS reviewhelpfulvotes (
  reviewid   INT NOT NULL REFERENCES reviews(reviewid)     ON DELETE CASCADE,
  customerid INT NOT NULL REFERENCES customers(customerid) ON DELETE CASCADE,
  votedat    TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (reviewid, customerid)
);

-- ── Discounts (coupons) ───────────────────────────────────
-- Checkout (commerce.js) already reads activestatus/startdate/enddate; the admin screens use the rest.
CREATE TABLE IF NOT EXISTS discounts (
  discountid SERIAL PRIMARY KEY,
  code       VARCHAR(50) NOT NULL UNIQUE,
  createdat  TIMESTAMP DEFAULT NOW()
);
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS description        TEXT;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS discounttype       VARCHAR(20) DEFAULT 'percentage';
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS discountpercentage NUMERIC(5,2);
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS discountamount     NUMERIC(10,2);
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS minordervalue      NUMERIC(12,2) DEFAULT 0;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS maxdiscountamount  NUMERIC(10,2);
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS usagelimit         INT;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS usagecount         INT DEFAULT 0;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS startdate          TIMESTAMP DEFAULT NOW();
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS enddate            TIMESTAMP;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS activestatus       SMALLINT DEFAULT 1;
ALTER TABLE discounts ADD COLUMN IF NOT EXISTS showpublicly       BOOLEAN DEFAULT FALSE;

-- The original Postgres layout had value NOT NULL with no default; new coupons use discountpercentage/discountamount instead.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='discounts' AND column_name='value' AND is_nullable='NO') THEN
    ALTER TABLE discounts ALTER COLUMN value DROP NOT NULL;
  END IF;
END $$;

SELECT 'Phase 9g reviews and discounts complete' AS result;
