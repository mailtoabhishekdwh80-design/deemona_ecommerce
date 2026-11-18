-- Phase 9c: columns and tables the payment gateway code needs. Additive and safe to run more than once.
-- (Some of these may already exist on a database migrated from MySQL; IF NOT EXISTS makes that harmless.)

ALTER TABLE payments ADD COLUMN IF NOT EXISTS gatewayorderid   VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymentgateway   VARCHAR(30);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gatewaypaymentid VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS authorizedat     TIMESTAMP;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS capturedat       TIMESTAMP;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS failurecode      VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS failurereason    TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refundamount     NUMERIC(12,2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refundreference  VARCHAR(200);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refunddate       TIMESTAMP;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updatedat        TIMESTAMP;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS refundstatus VARCHAR(50);

CREATE TABLE IF NOT EXISTS paymentattempts (
  attemptid        SERIAL PRIMARY KEY,
  paymentid        INT NOT NULL REFERENCES payments(paymentid),
  orderid          INT NOT NULL,
  gatewayorderid   VARCHAR(100),
  gatewaypaymentid VARCHAR(100),
  paymentmethod    VARCHAR(50),
  status           VARCHAR(50) NOT NULL,
  amount           NUMERIC(12,2),
  currency         VARCHAR(3) NOT NULL DEFAULT 'INR',
  failurecode      VARCHAR(100),
  failurereason    TEXT,
  ipaddress        VARCHAR(45),
  useragent        VARCHAR(200),
  attemptedat      TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_paymentattempts_payment ON paymentattempts (paymentid);

CREATE TABLE IF NOT EXISTS paymentlinks (
  linkid        SERIAL PRIMARY KEY,
  orderid       INT NOT NULL,
  customerid    INT NOT NULL,
  gatewaylinkid VARCHAR(100) NOT NULL,
  shorturl      VARCHAR(300) NOT NULL,
  amount        NUMERIC(12,2) NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'created',
  expiresat     TIMESTAMP,
  paidat        TIMESTAMP,
  createdat     TIMESTAMP NOT NULL DEFAULT NOW()
);

SELECT 'Phase 9c payments migration complete' AS result;
