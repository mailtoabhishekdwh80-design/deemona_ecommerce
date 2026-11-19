-- Phase 9m: hardening batch — financial audit log, COD write-off control, admin two-factor.
-- Idempotent (safe to run twice).
-- Rollback (manual): DROP TABLE IF EXISTS cod_adjustment_events, cod_adjustments, financial_audit_log CASCADE;
--                    DROP FUNCTION IF EXISTS deny_row_change();
--                    ALTER TABLE AdminUsers DROP COLUMN twofactorenabled, DROP COLUMN twofasecret, DROP COLUMN twofapending,
--                      DROP COLUMN twofabackup, DROP COLUMN twofalaststep, DROP COLUMN twofaenabledat;

-- ── Append-only guard: rows in the tables below can be added, never changed or deleted ─────────
CREATE OR REPLACE FUNCTION deny_row_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% is append-only: % is not allowed', TG_TABLE_NAME, TG_OP USING ERRCODE = 'integrity_constraint_violation';
END;
$$ LANGUAGE plpgsql;

-- ── Financial audit log ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS financial_audit_log (
  auditid     BIGSERIAL PRIMARY KEY,
  occurredat  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actortype   VARCHAR(10) NOT NULL DEFAULT 'admin' CHECK (actortype IN ('admin','customer','seller','system','gateway')),
  actorid     INT,
  actorrole   VARCHAR(20),
  actoremail  VARCHAR(150),
  action      VARCHAR(60) NOT NULL,               -- e.g. payment.refund, cod.writeoff_approved, settlement.paid
  entitytype  VARCHAR(30) NOT NULL,               -- payment, order, return, cod_payout, settlement, commission_rule ...
  entityid    VARCHAR(40),
  amount      NUMERIC(14,2),
  beforevalue JSONB,
  aftervalue  JSONB,
  note        TEXT,
  ip          VARCHAR(64)
);
CREATE INDEX IF NOT EXISTS idx_fal_time   ON financial_audit_log (occurredat DESC);
CREATE INDEX IF NOT EXISTS idx_fal_action ON financial_audit_log (action, occurredat DESC);
CREATE INDEX IF NOT EXISTS idx_fal_entity ON financial_audit_log (entitytype, entityid);
DROP TRIGGER IF EXISTS fal_append_only ON financial_audit_log;
CREATE TRIGGER fal_append_only BEFORE UPDATE OR DELETE ON financial_audit_log
  FOR EACH ROW EXECUTE FUNCTION deny_row_change();

-- ── COD write-offs: who asked, why, on what evidence, who approved ──────────
ALTER TABLE stored_files DROP CONSTRAINT IF EXISTS stored_files_kind_check;
ALTER TABLE stored_files ADD CONSTRAINT stored_files_kind_check CHECK (kind IN ('kyc','product_image','cod_evidence'));

CREATE TABLE IF NOT EXISTS cod_adjustments (
  adjustmentid     SERIAL PRIMARY KEY,
  remittanceid     INT NOT NULL REFERENCES cod_remittances(remittanceid),
  kind             VARCHAR(12) NOT NULL CHECK (kind IN ('shortfall','overpayment')),
  amount           NUMERIC(12,2) NOT NULL CHECK (amount >= 0),     -- the size of the difference, always positive
  reasoncode       VARCHAR(30) NOT NULL CHECK (reasoncode IN
                     ('courier_deduction','weight_discrepancy','lost_or_damaged_in_transit','fee_difference','rounding','courier_overpaid','duplicate_payment','other')),
  note             TEXT NOT NULL,
  evidencefileid   UUID REFERENCES stored_files(fileid),
  status           VARCHAR(20) NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval','approved','rejected')),
  requiresapproval BOOLEAN NOT NULL DEFAULT false,
  requestedby      INT NOT NULL,
  requestedat      TIMESTAMP NOT NULL DEFAULT NOW(),
  approvedby       INT,
  approvedat       TIMESTAMP,
  selfapproved     BOOLEAN NOT NULL DEFAULT false,                 -- approved by the person who asked (allowed only when there is no other finance admin)
  decisionnote     TEXT
);
CREATE INDEX IF NOT EXISTS idx_cod_adj_remit ON cod_adjustments (remittanceid);
CREATE INDEX IF NOT EXISTS idx_cod_adj_status ON cod_adjustments (status);
CREATE UNIQUE INDEX IF NOT EXISTS ux_cod_adj_one_pending ON cod_adjustments (remittanceid) WHERE status = 'pending_approval';

CREATE TABLE IF NOT EXISTS cod_adjustment_events (
  eventid      BIGSERIAL PRIMARY KEY,
  adjustmentid INT NOT NULL REFERENCES cod_adjustments(adjustmentid),
  event        VARCHAR(20) NOT NULL CHECK (event IN ('requested','auto_approved','approved','self_approved','rejected')),
  actorid      INT NOT NULL,
  note         TEXT,
  createdat    TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cod_adj_events ON cod_adjustment_events (adjustmentid, eventid);
DROP TRIGGER IF EXISTS cod_adj_events_append_only ON cod_adjustment_events;
CREATE TRIGGER cod_adj_events_append_only BEFORE UPDATE OR DELETE ON cod_adjustment_events
  FOR EACH ROW EXECUTE FUNCTION deny_row_change();

-- ── Admin two-factor sign-in ────────────────────────────────────
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofactorenabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofasecret      TEXT;          -- encrypted (or 'plain:' when no key is configured)
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofapending     TEXT;          -- secret shown during setup, not active until verified
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofabackup      TEXT;          -- JSON array of SHA-256 hashes of one-time backup codes
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofalaststep    BIGINT;        -- last accepted 30-second step, so a code cannot be used twice
ALTER TABLE AdminUsers ADD COLUMN IF NOT EXISTS twofaenabledat   TIMESTAMP;

SELECT 'Phase 9m hardening complete' AS result;
