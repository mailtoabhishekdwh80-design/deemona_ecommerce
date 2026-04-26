with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

old = """  const [[countRow]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM Products p LEFT JOIN Categories c ON c.CategoryID=p.CategoryID WHERE ${where.join(' A"""

new = """  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' A"""

code = code.replace(old, new)

# Fix countRow reference
code = code.replace(
    "ok(res, { products:rows, pagination:{ total:countRow.total, page, limit, pages:Math.ceil(countRow.total/limit) } });",
    """const countRow = Array.isArray(countRows[0]) ? countRows[0][0] : countRows[0];
  const total = parseInt(countRow?.total || 0);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, { products:actualRows, pagination:{ total, page, limit, pages:Math.ceil(total/limit) } });"""
)

# Fix SQL to use lowercase table/column names
code = code.replace(
    "const where = ['p.IsActive=true','(p.ShowPublicly=true OR p.ShowPublicly IS NULL)'];",
    "const where = ['p.isactive=true','(p.showpublicly=true OR p.showpublicly IS NULL)'];"
)
code = code.replace(
    "if (search)   { where.push('(p.Name LIKE ? OR p.Description LIKE ? OR p.Brand LIKE ? OR p.Tags LIKE ?)');",
    "if (search)   { where.push('(p.name ILIKE ? OR p.description ILIKE ? OR p.brand ILIKE ? OR p.tags ILIKE ?)'); "
)
code = code.replace(
    "if (category) { where.push('(c.CategoryName=? OR p.CategoryID=(SELECT CategoryID FROM Categories WHERE CategoryName=?",
    "if (category) { where.push('(c.categoryname=? OR p.categoryid=(SELECT categoryid FROM categories WHERE categoryname=?"
)
code = code.replace(
    "if (minPrice) { where.push('p.Price>=?');",
    "if (minPrice) { where.push('p.price>=?');"
)
code = code.replace(
    "if (maxPrice) { where.push('p.Price<=?');",
    "if (maxPrice) { where.push('p.price<=?');"
)
code = code.replace(
    "if (minRating){ where.push('p.AverageRating>=?');",
    "if (minRating){ where.push('p.averagerating>=?');"
)
code = code.replace(
    "if (inStock==='true') { where.push('p.StockQuantity>0'); }",
    "if (inStock==='true') { where.push('p.stockquantity>0'); }"
)
code = code.replace(
    "if (featured==='true'){ where.push('p.IsFeatured=true'); }",
    "if (featured==='true'){ where.push('p.isfeatured=true'); }"
)
code = code.replace(
    "if (brand)    { where.push('p.Brand LIKE ?');",
    "if (brand)    { where.push('p.brand ILIKE ?');"
)
code = code.replace(
    "const sortMap = { price_asc:'p.Price ASC', price_desc:'p.Price DESC', rating:'p.AverageRating DESC', newest:'p.Created",
    "const sortMap = { price_asc:'p.price ASC', price_desc:'p.price DESC', rating:'p.averagerating DESC', newest:'p.createdat"
)
code = code.replace(
    "const orderBy = sortMap[sort]||'p.IsFeatured DESC,p.ViewsCount DESC';",
    "const orderBy = sortMap[sort]||'p.isfeatured DESC,p.viewscount DESC';"
)
code = code.replace(
    """  const [rows] = await pool.execute(
    `SELECT p.ProductID,p.CategoryID,p.SupplierID,p.Name,p.Description,p.Price,p.MRP,p.Brand,p.SKU,
            p.AverageRating,p.ReviewsCount,p.StockQuantity,p.IsFeatured,p.ImageURLs,
            c.CategoryName,
            CASE WHEN p.MRP>0 THEN ROUND((p.MRP-p.Price)*100.0/p.MRP,0) ELSE 0 END AS DiscountPct
     FROM Products p LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
     WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,""",
    """  const [rows] = await pool.execute(
    `SELECT p.productid,p.categoryid,p.supplierid,p.name,p.description,p.price,p.mrp,p.brand,p.sku,
            p.averagerating,p.reviewscount,p.stockquantity,p.isfeatured,p.imageurls,
            c.categoryname,
            CASE WHEN p.mrp>0 THEN ROUND((p.mrp-p.price)*100.0/p.mrp,0) ELSE 0 END AS discountpct
     FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
     WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
