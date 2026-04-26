with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

# Find where to insert - after the /inventory/alerts/all route
insert_point = code.find("router.get('/inventory/:id'")

stub_routes = """
router.get('/inventory/summary', authenticate, adminOnly, wrap(async (req,res) => {
  const [result] = await pool.execute(\`
    SELECT 
      COUNT(DISTINCT p.productid) AS totalskus,
      SUM(p.stockquantity) AS totalunits,
      SUM(CASE WHEN p.stockquantity > p.reorderlevel THEN 1 ELSE 0 END) AS instock,
      SUM(CASE WHEN p.stockquantity <= p.reorderlevel AND p.stockquantity > 0 THEN 1 ELSE 0 END) AS lowstock,
      SUM(CASE WHEN p.stockquantity = 0 THEN 1 ELSE 0 END) AS outofstock,
      SUM(p.stockquantity * COALESCE(p.costprice, 0)) AS totalstockvalue
    FROM products p WHERE p.isactive = true
  \`);
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { summary: row || {} });
}));

router.get('/inventory/alerts', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(\`
    SELECT p.productid, p.name, p.sku, p.stockquantity, p.reorderlevel
    FROM products p 
    WHERE p.isactive=true AND p.stockquantity <= p.reorderlevel 
    ORDER BY p.stockquantity ASC LIMIT 20
  \`);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);
}));

router.get('/inventory/suppliers/all', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, []); // Suppliers feature not implemented yet
}));

router.get('/inventory/purchase-orders', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, { purchaseOrders: [] }); // Purchase orders not implemented yet
}));

router.get('/inventory/reorder-suggestions', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, { suggestions: [] }); // Reorder suggestions not implemented yet
}));

"""

code = code[:insert_point] + stub_routes + code[insert_point:]

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Added stub endpoints!")
