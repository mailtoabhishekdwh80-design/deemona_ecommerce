-- phase6: columns the order/payment code writes that the live database was missing.
-- Idempotent (ADD COLUMN IF NOT EXISTS). Rollback: ALTER TABLE ... DROP COLUMN for each below (all nullable, unused by older code).
ALTER TABLE orders   ADD COLUMN IF NOT EXISTS couponcode VARCHAR(50);

-- used by routes/payments.js for online payments (Razorpay/Stripe)
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gatewayorderid   VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paymentgateway   VARCHAR(30);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gatewaypaymentid VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS capturedat       TIMESTAMP;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updatedat        TIMESTAMP DEFAULT NOW();
