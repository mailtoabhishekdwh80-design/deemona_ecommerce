-- Phase 9q: shipment tracking timeline. Additive and safe to run more than once.
-- Rollback (manual): DROP TABLE IF EXISTS shipment_events;
-- One row per step of a parcel's journey. Written by status changes in the admin panel and by admins adding notes.
-- When a courier is integrated later, its status updates write rows here too (source 'courier').
CREATE TABLE IF NOT EXISTS shipment_events (
  eventid     SERIAL PRIMARY KEY,
  orderid     INT NOT NULL REFERENCES orders(orderid) ON DELETE CASCADE,
  stage       VARCHAR(20) NOT NULL CHECK (stage IN
                ('confirmed','packed','handed_to_courier','in_transit','out_for_delivery','attempt_failed','delivered','returned','note')),
  location    VARCHAR(150),
  note        VARCHAR(500),
  visible     BOOLEAN NOT NULL DEFAULT true,          -- false = internal note, never shown to the customer
  source      VARCHAR(10) NOT NULL DEFAULT 'admin' CHECK (source IN ('system','admin','courier')),
  actorid     INT,
  receivedby  VARCHAR(120),                           -- on 'delivered': who took the parcel
  eventat     TIMESTAMP NOT NULL DEFAULT NOW(),
  createdat   TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_shipment_events_order ON shipment_events (orderid, eventat);
-- Columns older code already reads but the base schema never created.
ALTER TABLE shipping ADD COLUMN IF NOT EXISTS deliveryattempts INT NOT NULL DEFAULT 0;
ALTER TABLE shipping ADD COLUMN IF NOT EXISTS deliverynotes    TEXT;
ALTER TABLE shipping ADD COLUMN IF NOT EXISTS shippedat        TIMESTAMP;
