-- Phase 9l: fraud review, return pickups, COD reconciliation, private file storage.
-- Additive and safe to run more than once. Existing rows and routes are untouched.
-- Rollback (manual): DROP TABLE IF EXISTS cod_collections, cod_remittances, order_risk, stored_files CASCADE;
--                    ALTER TABLE return_requests DROP COLUMN pickupstatus, ... (columns listed below)

-- ── Fraud: one risk assessment per order ───────────────────────
CREATE TABLE IF NOT EXISTS order_risk (
  orderid      INT PRIMARY KEY REFERENCES orders(orderid) ON DELETE CASCADE,
  score        INT  NOT NULL DEFAULT 0,
  level        VARCHAR(10) NOT NULL DEFAULT 'low' CHECK (level IN ('low','medium','high')),
  reasons      TEXT NOT NULL DEFAULT '[]',                 -- JSON array of {code, points, detail}
  reviewstatus VARCHAR(10) NOT NULL DEFAULT 'none' CHECK (reviewstatus IN ('none','pending','cleared','blocked')),
  reviewnote   TEXT,
  reviewedby   INT,
  reviewedat   TIMESTAMP,
  createdat    TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat    TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_risk_review ON order_risk (reviewstatus, score DESC);

-- ── Return pickup (scheduled and tracked by hand; no courier API) ─
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupstatus   VARCHAR(15) NOT NULL DEFAULT 'none';
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupdate     DATE;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupslot     VARCHAR(40);
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupaddress  TEXT;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupcarrier  VARCHAR(100);
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickuptracking VARCHAR(100);
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupattempts INT NOT NULL DEFAULT 0;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickupnote     TEXT;
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS pickedupat     TIMESTAMP;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'return_requests_pickupstatus_chk') THEN
    ALTER TABLE return_requests ADD CONSTRAINT return_requests_pickupstatus_chk
      CHECK (pickupstatus IN ('none','scheduled','picked_up','failed','cancelled'));
  END IF;
END $$;

-- ── COD reconciliation ─────────────────────────────────────────
-- A courier collects cash from the customer, then pays it to us later in batches (remittances), minus a fee.
--   pending (nothing recorded) -> collected (courier has the cash) -> remitted (the batch arrived, amounts match)
--                                                                  -> disputed (batch did not match)
--   collected -> not_collected (customer refused / delivery failed: no cash exists)
CREATE TABLE IF NOT EXISTS cod_remittances (
  remittanceid SERIAL PRIMARY KEY,
  carrier      VARCHAR(100) NOT NULL,
  reference    VARCHAR(100) NOT NULL,                      -- the courier's UTR / statement number
  amountreceived NUMERIC(12,2) NOT NULL CHECK (amountreceived >= 0),
  fee          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (fee >= 0),   -- COD handling fee the courier kept
  expectedamount NUMERIC(12,2) NOT NULL DEFAULT 0,         -- sum of the linked collections minus the fee
  variance     NUMERIC(12,2) NOT NULL DEFAULT 0,           -- received - expected (negative = courier paid short)
  status       VARCHAR(10) NOT NULL DEFAULT 'matched' CHECK (status IN ('matched','mismatch','resolved')),
  receivedon   DATE NOT NULL DEFAULT CURRENT_DATE,
  note         TEXT,
  createdby    INT,
  createdat    TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (carrier, reference)
);

CREATE TABLE IF NOT EXISTS cod_collections (
  collectionid    SERIAL PRIMARY KEY,
  orderid         INT NOT NULL UNIQUE REFERENCES orders(orderid) ON DELETE CASCADE,
  expectedamount  NUMERIC(12,2) NOT NULL,                  -- the order total when it was recorded
  collectedamount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (collectedamount >= 0),
  status          VARCHAR(15) NOT NULL DEFAULT 'collected'
                  CHECK (status IN ('collected','remitted','disputed','not_collected')),
  carrier         VARCHAR(100),
  collectedon     DATE,
  remittanceid    INT REFERENCES cod_remittances(remittanceid),
  note            TEXT,
  recordedby      INT,
  createdat       TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat       TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cod_status ON cod_collections (status, collectedon);
CREATE INDEX IF NOT EXISTS idx_cod_remit  ON cod_collections (remittanceid);

-- ── Private file storage (KYC documents, product images) ───────
-- KYC bytes are stored ENCRYPTED (AES-256-GCM, key in env KYC_ENCRYPTION_KEY). Product images are public and stored as-is.
CREATE TABLE IF NOT EXISTS stored_files (
  fileid     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind       VARCHAR(20) NOT NULL CHECK (kind IN ('kyc','product_image')),
  ownertype  VARCHAR(10) NOT NULL CHECK (ownertype IN ('seller','admin')),
  ownerid    INT NOT NULL,
  filename   VARCHAR(200),
  mimetype   VARCHAR(50) NOT NULL,
  sizebytes  INT NOT NULL,
  sha256     CHAR(64) NOT NULL,
  encrypted  BOOLEAN NOT NULL DEFAULT false,
  iv         BYTEA,
  authtag    BYTEA,
  data       BYTEA NOT NULL,
  createdat  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_stored_files_owner ON stored_files (kind, ownertype, ownerid);

ALTER TABLE seller_kyc_documents ADD COLUMN IF NOT EXISTS fileid UUID REFERENCES stored_files(fileid);

-- Who opened which private file, and when (KYC documents hold personal data).
CREATE TABLE IF NOT EXISTS file_access_log (
  logid     SERIAL PRIMARY KEY,
  fileid    UUID,
  actortype VARCHAR(10) NOT NULL,
  actorid   INT,
  action    VARCHAR(20) NOT NULL DEFAULT 'view',
  ip        VARCHAR(60),
  createdat TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_file_access_file ON file_access_log (fileid, createdat DESC);

SELECT 'Phase 9l fraud/pickup/COD/files complete' AS result;
