-- Phase 9n: one row per refund. Replaces the single refundamount/refundreference on payments, which could only
-- hold the LAST refund (a second partial refund overwrote the first) and said nothing about whether the gateway
-- ever completed it. Idempotent: safe to run again.

CREATE TABLE IF NOT EXISTS refunds (
  refundid        SERIAL PRIMARY KEY,
  paymentid       INT NOT NULL REFERENCES payments(paymentid) ON DELETE CASCADE,
  orderid         INT NOT NULL REFERENCES orders(orderid) ON DELETE CASCADE,
  returnid        INT REFERENCES return_requests(returnid) ON DELETE SET NULL,
  gateway         VARCHAR(20) NOT NULL CHECK (gateway IN ('razorpay','stripe','manual')),
  amount          NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  currency        VARCHAR(10) DEFAULT 'INR',
  reason          VARCHAR(40),
  speed           VARCHAR(10),
  status          VARCHAR(20) NOT NULL CHECK (status IN ('requested','processing','processed','failed','manual')),
  source          VARCHAR(10) NOT NULL DEFAULT 'admin' CHECK (source IN ('admin','return','gateway')),
  idempotencykey  VARCHAR(100),
  gatewayrefundid VARCHAR(100),
  gatewaystatus   VARCHAR(40),
  failurereason   TEXT,
  requestedby     INT,
  requestedat     TIMESTAMP NOT NULL DEFAULT NOW(),
  sentat          TIMESTAMP,
  processedat     TIMESTAMP,
  updatedat       TIMESTAMP NOT NULL DEFAULT NOW(),
  note            TEXT
);
-- the same request can never create two live refunds, and one gateway refund maps to exactly one row
CREATE UNIQUE INDEX IF NOT EXISTS uq_refunds_idem ON refunds(idempotencykey) WHERE idempotencykey IS NOT NULL AND status <> 'failed';
CREATE UNIQUE INDEX IF NOT EXISTS uq_refunds_gwid ON refunds(gatewayrefundid) WHERE gatewayrefundid IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_refunds_payment ON refunds(paymentid);
CREATE INDEX IF NOT EXISTS ix_refunds_order   ON refunds(orderid);
CREATE INDEX IF NOT EXISTS ix_refunds_return  ON refunds(returnid);
CREATE INDEX IF NOT EXISTS ix_refunds_status  ON refunds(status);

-- Refunds that already exist on payments become rows, so the reports start from a consistent picture.
INSERT INTO refunds (paymentid, orderid, gateway, amount, currency, reason, status, source, gatewayrefundid, processedat, requestedat, note)
SELECT p.paymentid, p.orderid,
       CASE WHEN p.paymentgateway IN ('razorpay','stripe') THEN p.paymentgateway ELSE 'manual' END,
       p.refundamount, COALESCE(p.currency,'INR'), 'earlier_record',
       CASE WHEN p.paymentgateway IN ('razorpay','stripe') THEN 'processed' ELSE 'manual' END,
       'admin',
       CASE WHEN p.refundreference LIKE 'rfnd\_%' OR p.refundreference LIKE 're\_%' THEN p.refundreference END,
       COALESCE(p.refunddate, NOW()), COALESCE(p.refunddate, NOW()),
       'Imported from the payment record' || COALESCE(' (ref ' || p.refundreference || ')', '')
  FROM payments p
 WHERE p.refundamount IS NOT NULL AND p.refundamount > 0
   AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.paymentid = p.paymentid);
