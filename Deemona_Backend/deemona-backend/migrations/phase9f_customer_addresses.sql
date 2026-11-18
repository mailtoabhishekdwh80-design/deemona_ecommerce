-- Phase 9f: saved delivery addresses (GET/POST/PUT/DELETE /api/addresses). The code uses `customeraddresses`;
-- the Postgres schema only had `addresses` with different column names. Additive and safe to run more than once.
CREATE TABLE IF NOT EXISTS customeraddresses (
  addressid   SERIAL PRIMARY KEY,
  customerid  INT NOT NULL REFERENCES customers(customerid) ON DELETE CASCADE,
  fullname    VARCHAR(200) NOT NULL,
  phone       VARCHAR(20)  NOT NULL,
  line1       VARCHAR(300) NOT NULL,
  line2       VARCHAR(300),
  city        VARCHAR(100) NOT NULL,
  state       VARCHAR(100) NOT NULL,
  pincode     VARCHAR(20)  NOT NULL,
  country     VARCHAR(100) NOT NULL DEFAULT 'India',
  addresstype VARCHAR(10)  NOT NULL DEFAULT 'home',
  isdefault   BOOLEAN      NOT NULL DEFAULT FALSE,
  createdat   TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_customeraddresses_customer ON customeraddresses (customerid);
SELECT 'Phase 9f customer addresses complete' AS result;
