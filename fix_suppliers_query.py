with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix GET /suppliers/all query to use lowercase and match actual database schema
old_query = """const [rows] = await pool.execute(`
    SELECT s.*,
           COUNT(p.ProductID)                         AS ProductCount,
           SUM(p.StockQuantity)                       AS TotalStock,
           SUM(p.StockQuantity * p.CostPrice)         AS TotalStockValue
    FROM Suppliers s
    LEFT JOIN Products p ON p.SupplierID=s.SupplierID AND p.IsActive=true
    WHERE ${where.join(' AND ')}
    GROUP BY s.SupplierID
    ORDER BY s.Name
  `, params);

  ok(res, rows);"""

new_query = """const [rows] = await pool.execute(`
    SELECT s.supplierid, s.name, s.email, s.phone, s.city, s.country,
           COUNT(p.productid) AS productcount,
           SUM(p.stockquantity) AS totalstock,
           SUM(p.stockquantity * p.costprice) AS totalstockvalue
    FROM suppliers s
    LEFT JOIN products p ON p.supplierid=s.supplierid AND p.isactive=true
    WHERE ${where.join(' AND ')}
    GROUP BY s.supplierid, s.name, s.email, s.phone, s.city, s.country
    ORDER BY s.name
  `, params);

  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);"""

code = code.replace(old_query, new_query)

# Fix the WHERE clause too
code = code.replace("const where  = ['s.IsActive=true'];", "const where  = ['s.isactive=true'];")
code = code.replace("where.push('(s.Name LIKE ? OR s.ContactEmail LIKE ? OR s.City LIKE ?)');", 
                   "where.push('(s.name ILIKE ? OR s.email ILIKE ? OR s.city ILIKE ?)');")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed GET /suppliers/all to use lowercase columns!")
