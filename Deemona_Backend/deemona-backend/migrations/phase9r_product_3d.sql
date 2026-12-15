-- Phase 9r: optional 3D model (GLB) link per product, shown as "View in 3D" on the product page.
-- Additive and safe to run more than once. Rollback (manual): ALTER TABLE products DROP COLUMN IF EXISTS model3d;
ALTER TABLE products ADD COLUMN IF NOT EXISTS model3d VARCHAR(500);
