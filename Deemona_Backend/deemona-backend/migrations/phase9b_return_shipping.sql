-- Phase 9b: remember how much of the shipping charge was refunded with a return,
-- so the reports can count the shipping Deemona kept (and the courier cost it paid) on returned orders.
-- Additive and safe to run more than once.
ALTER TABLE return_requests ADD COLUMN IF NOT EXISTS shippingrefunded NUMERIC(12,2) NOT NULL DEFAULT 0;
SELECT 'Phase 9b return shipping migration complete' AS result;
