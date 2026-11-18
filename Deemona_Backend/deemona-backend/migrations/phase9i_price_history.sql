-- Phase 9i: product price history. The product routes read and write this table; it was never created in Postgres.
CREATE TABLE IF NOT EXISTS productpricehistory (
  historyid    SERIAL PRIMARY KEY,
  productid    INT NOT NULL REFERENCES products(productid) ON DELETE CASCADE,
  oldprice     NUMERIC(12,2),
  newprice     NUMERIC(12,2),
  changereason VARCHAR(200),
  changedby    INT,
  changedat    TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pph_product ON productpricehistory(productid, changedat DESC);
SELECT 'Phase 9i price history complete' AS result;
