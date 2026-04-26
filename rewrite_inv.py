with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find and replace lines 217-232
new_route = """router.get('/inventory', authenticate, adminOnly, wrap(async (req,res) => {
  const { sort='stock_asc', status, search } = req.query;
  const page = parseInt(req.query.page||1);
  const limit = parseInt(req.query.limit||100);
  const offset = (page-1)*limit;
  const where = ['p.isactive=true']; const params = [];
  if (status==='low_stock')     { where.push('p.stockquantity<=p.reorderlevel AND p.stockquantity>0'); }
  if (status==='out_of_stock')  { where.push('p.stockquantity=0'); }
  if (status==='in_stock')      { where.push('p.stockquantity>p.reorderlevel'); }
  if (search) { where.push('(p.name ILIKE ? OR p.sku ILIKE ?)'); const q=`%${search}%`; params.push(q,q); }
  const sortMap = { stock_asc:'p.stockquantity ASC', stock_desc:'p.stockquantity DESC', value_desc:'p.stockquantity*p.costprice DESC', name:'p.name ASC' };
  const orderBy = sortMap[sort]||'p.stockquantity ASC';
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' AND ')}`,
    params
  );
  const [rows] = await pool.execute(
    `SELECT p.productid,p.name,p.sku,p.brand,c.categoryname,p.suppliername,
            p.stockquantity,p.reorderlevel,p.price,p.costprice,p.updatedat,
            COALESCE(p.stockquantity,0) AS availableqty,
            0 AS reservedqty,
            COALESCE(p.stockquantity,0)*COALESCE(p.costprice,0) AS stockvalue,
            CASE WHEN p.stockquantity=0 THEN 'out_of_stock'
                 WHEN p.stockquantity<=p.reorderlevel THEN 'low_stock'
                 WHEN p.stockquantity>p.reorderlevel*3 THEN 'overstock'
                 ELSE 'in_stock' END AS stockstatus
     FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
     WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const cr = Array.isArray(countRows[0]) ? countRows[0][0] : countRows[0];
  const total = parseInt(cr?.total||0);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, { inventory:actualRows, pagination:{ total, page, limit, pages:Math.ceil(total/limit) } });
}));
"""

# Replace lines 216-231 (index 216 to 231 inclusive)
lines[216:232] = [new_route + '\n']

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
