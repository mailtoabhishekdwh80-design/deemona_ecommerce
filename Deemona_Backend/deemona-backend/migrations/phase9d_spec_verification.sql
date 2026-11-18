-- Phase 9d: spec verification. specsstatus: NULL = no specs yet, 'ai' = extracted by AI from the product's own text,
-- 'verified' = an admin checked and confirmed them. Additive and safe to run more than once.
ALTER TABLE products ADD COLUMN IF NOT EXISTS specsstatus     VARCHAR(20);
ALTER TABLE products ADD COLUMN IF NOT EXISTS specsverifiedat  TIMESTAMP;
ALTER TABLE products ADD COLUMN IF NOT EXISTS specsverifiedby  INT;

-- Existing AI-extracted specs become 'ai' (unverified). Never touches rows already marked.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='specs') THEN
    UPDATE products SET specsstatus='ai'
     WHERE specsstatus IS NULL AND specs IS NOT NULL AND specs <> '{}'::jsonb;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_specsstatus ON products (specsstatus);
SELECT 'Phase 9d spec verification complete' AS result;
