// routes/catalogue.js  — Categories + Products + Inventory (MySQL)
'use strict';
const router = require('express').Router();
const { body, param, query } = require('express-validator');
const pool   = require('../config/db');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');

// ══ CATEGORIES ══════════════════════════════════════════════

router.get('/categories', wrap(async (req,res) => {
  const active = req.query.includeInactive==='true' ? '1=1' : 'c.IsActive=true';
  const [rows] = await pool.execute(
    `SELECT c.CategoryID,c.CategoryName,c.Description,c.ParentID,c.IsActive,
            pc.CategoryName AS ParentName, COUNT(p.ProductID) AS ProductCount
     FROM Categories c
     LEFT JOIN Categories pc ON pc.CategoryID=c.ParentID
     LEFT JOIN Products   p  ON p.CategoryID=c.CategoryID AND p.IsActive=true
     WHERE ${active}
     GROUP BY c.CategoryID,c.CategoryName,c.Description,c.ParentID,c.IsActive,pc.CategoryName
     ORDER BY c.CategoryName`
  );
  ok(res, rows);
}));

router.get('/categories/:id', [param('id').isInt()], validate, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT c.*,pc.CategoryName AS ParentName,COUNT(p.ProductID) AS ProductCount
     FROM Categories c
     LEFT JOIN Categories pc ON pc.CategoryID=c.ParentID
     LEFT JOIN Products   p  ON p.CategoryID=c.CategoryID AND p.IsActive=true
     WHERE c.CategoryID=? GROUP BY c.CategoryID`, [toInt(req.params.id)]
  );
  if (!rows.length) return fail(res, 'Category not found', 404);
  ok(res, rows[0]);
}));

router.get('/categories/:id/products', [param('id').isInt()], validate, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { sort='relevance' } = req.query;
  const sortMap = { price_asc:'p.price ASC', price_desc:'p.price DESC', rating:'p.averagerating DESC', newest:'p.createdat DESC' };
  const orderBy = sortMap[sort] || 'p.IsFeatured DESC, p.ViewsCount DESC';
  const [countRows2] = await pool.execute('SELECT COUNT(*) AS total FROM products p WHERE p.categoryid=? AND p.isactive=true', [toInt(req.params.id)]);
  const [rows] = await pool.execute(
    `SELECT p.ProductID,p.Name,p.Price,p.MRP,p.AverageRating,p.ReviewsCount,p.StockQuantity,p.IsFeatured,p.ImageURLs,
            CASE WHEN p.MRP>0 THEN ROUND((p.MRP-p.Price)*100.0/p.MRP,0) ELSE 0 END AS DiscountPct
     FROM Products p WHERE p.CategoryID=? AND p.IsActive=true ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    
  );
  const cr2 = Array.isArray(countRows2[0]) ? countRows2[0][0] : countRows2[0];
  const total2 = parseInt(cr2?.total || 0);
  const actualRows2 = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, { products:actualRows2, pagination:{ total:total2, page, limit, pages:Math.ceil(total2/limit) } });
}));

router.post('/categories', authenticate, adminOnly,
  [body('categoryName').notEmpty().trim()], validate,
  wrap(async (req,res) => {
    const { categoryName, description, parentCategoryID } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO Categories(CategoryName,Description,ParentCategoryID) VALUES(?,?,?)',
      [categoryName, description||null, parentCategoryID||null]
    );
    ok(res, { categoryID:result.insertId, message:'Category created' }, 201);
  })
);

router.put('/categories/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { categoryName, description, isActive, parentCategoryID } = req.body;
    await pool.execute(
      `UPDATE Categories SET
         CategoryName=COALESCE(?,CategoryName), Description=COALESCE(?,Description),
         IsActive=COALESCE(?,IsActive), ParentCategoryID=COALESCE(?,ParentCategoryID)
       WHERE CategoryID=?`,
      [categoryName||null, description||null, isActive!=null?isActive:null, parentCategoryID||null, toInt(req.params.id)]
    );
    ok(res, { message:'Category updated' });
  })
);

router.delete('/categories/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await pool.execute('UPDATE Categories SET IsActive=false WHERE CategoryID=?', [toInt(req.params.id)]);
    ok(res, { message:'Category deactivated' });
  })
);

// ══ PRODUCTS ════════════════════════════════════════════════

router.get('/products', wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { search, category, minPrice, maxPrice, minRating, inStock, featured, brand, sort='relevance' } = req.query;
  const where = ['p.isactive=true','(p.showpublicly=true OR p.showpublicly IS NULL)']; const params = [];

  if (search)   { where.push('(p.name ILIKE ? OR p.description ILIKE ? OR p.brand ILIKE ? OR p.tags ILIKE ?)');  const q=`%${search}%`; params.push(q,q,q,q); }
  if (category) { where.push('(c.categoryname=? OR p.categoryid=(SELECT categoryid FROM categories WHERE categoryname=? LIMIT 1))'); params.push(category,category); }
  if (minPrice) { where.push('p.price>=?'); params.push(parseFloat(minPrice)); }
  if (maxPrice) { where.push('p.price<=?'); params.push(parseFloat(maxPrice)); }
  if (minRating){ where.push('p.averagerating>=?'); params.push(parseFloat(minRating)); }
  if (inStock==='true') { where.push('p.stockquantity>0'); }
  if (featured==='true'){ where.push('p.isfeatured=true'); }
  if (brand)    { where.push('p.brand ILIKE ?'); params.push(`%${brand}%`); }

  const sortMap = { price_asc:'p.price ASC', price_desc:'p.price DESC', rating:'p.averagerating DESC', newest:'p.createdat DESC', relevance:'p.isfeatured DESC,p.viewscount DESC' };
  const orderBy = sortMap[sort]||'p.isfeatured DESC,p.viewscount DESC';

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' AND ')}`, params
  );
  const [rows] = await pool.execute(
    `SELECT p.productid,p.categoryid,p.supplierid,p.name,p.description,p.price,p.mrp,p.brand,p.sku,
            p.averagerating,p.reviewscount,p.stockquantity,p.isfeatured,p.imageurls,
            c.categoryname,
            CASE WHEN p.mrp>0 THEN ROUND((p.mrp-p.price)*100.0/p.mrp,0) ELSE 0 END AS discountpct
     FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
     WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRow = Array.isArray(countRows[0]) ? countRows[0][0] : countRows[0];
  const total = parseInt(countRow?.total || 0);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, { products:actualRows, pagination:{ total, page, limit, pages:Math.ceil(total/limit) } });
}));

router.get('/products/:id', [param('id').isInt()], validate, wrap(async (req,res) => {
  const id = toInt(req.params.id);
  await pool.execute('UPDATE Products SET ViewsCount=COALESCE(ViewsCount,0)+1 WHERE ProductID=?', [id]);
  const [rows] = await pool.execute(
    `SELECT p.*,c.CategoryName,s.Name AS SupplierName
     FROM Products p
     LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
     LEFT JOIN Suppliers   s ON s.SupplierID=p.SupplierID
     WHERE p.ProductID=? AND p.IsActive=true`, [id]
  );
  if (!rows.length) return fail(res, 'Product not found', 404);
  const [related] = await pool.execute(
    `SELECT ProductID,Name,Price,MRP,AverageRating,ReviewsCount,StockQuantity,ImageURLs
     FROM Products WHERE CategoryID=? AND ProductID!=? AND IsActive=true
     ORDER BY AverageRating DESC LIMIT 6`, [rows[0].CategoryID, id]
  );
  ok(res, { ...rows[0], related });
}));

router.get('/products/:id/reviews', [param('id').isInt()], validate, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT r.*,CONCAT(c.FirstName,' ',c.LastName) AS CustomerName
     FROM Reviews r LEFT JOIN Customers c ON c.CustomerID=r.CustomerID
     WHERE r.ProductID=? AND r.ModerationStatus='approved' ORDER BY r.ReviewDate DESC`, [toInt(req.params.id)]
  );
  ok(res, rows);
}));

router.get('/products/:id/price-history', [param('id').isInt()], validate, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    'SELECT OldPrice,NewPrice,ChangedAt,ChangeReason FROM ProductPriceHistory WHERE ProductID=? ORDER BY ChangedAt DESC LIMIT 30',
    [toInt(req.params.id)]
  );
  ok(res, rows);
}));

router.post('/products', authenticate, adminOnly,
  [body('name').notEmpty(), body('price').isFloat({min:0}), body('categoryID').isInt()], validate,
  wrap(async (req,res) => {
    const { name,description,sku,brand,categoryID,supplierID,price,mrp,costPrice,stockQuantity,reorderLevel,weight,dimensions,tags,isFeatured,showPublicly } = req.body;
    const [result] = await pool.execute(
      `INSERT INTO Products(Name,Description,SKU,Brand,CategoryID,SupplierID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,Weight,Dimensions,Tags,IsFeatured,ShowPublicly,IsActive)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
      [name,description||null,sku||null,brand||null,categoryID,supplierID||null,price,mrp||price,costPrice||null,stockQuantity||0,reorderLevel||10,weight||null,dimensions||null,tags||null,isFeatured?1:0,showPublicly!==false?1:0]
    );
    ok(res, { productID:result.insertId, message:'Product created' }, 201);
  })
);

router.put('/products/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    const [old] = await pool.execute('SELECT Price FROM Products WHERE ProductID=?', [id]);
    const { name,description,sku,brand,categoryID,price,mrp,costPrice,stockQuantity,reorderLevel,tags,isFeatured,isActive,showPublicly } = req.body;
    if (price && old[0] && parseFloat(price)!==old[0].Price)
      await pool.execute('INSERT INTO ProductPriceHistory(ProductID,OldPrice,NewPrice,ChangeReason) VALUES(?,?,?,?)', [id, old[0].Price, price, 'Admin update']);
    await pool.execute(
      `UPDATE Products SET
         Name=COALESCE(?,Name),Description=COALESCE(?,Description),SKU=COALESCE(?,SKU),Brand=COALESCE(?,Brand),
         CategoryID=COALESCE(?,CategoryID),Price=COALESCE(?,Price),MRP=COALESCE(?,MRP),CostPrice=COALESCE(?,CostPrice),
         StockQuantity=COALESCE(?,StockQuantity),ReorderLevel=COALESCE(?,ReorderLevel),Tags=COALESCE(?,Tags),
         IsFeatured=COALESCE(?,IsFeatured),IsActive=COALESCE(?,IsActive),ShowPublicly=COALESCE(?,ShowPublicly),UpdatedAt=NOW()
       WHERE ProductID=?`,
      [name||null,description||null,sku||null,brand||null,categoryID||null,price||null,mrp||null,costPrice||null,stockQuantity!=null?stockQuantity:null,reorderLevel||null,tags||null,isFeatured!=null?isFeatured:null,isActive!=null?isActive:null,showPublicly!=null?showPublicly:null,id]
    );
    ok(res, { message:'Product updated' });
  })
);

router.patch('/products/:id/stock', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { adjustment, reason, newQuantity } = req.body;
    const id = toInt(req.params.id);
    const [old] = await pool.execute('SELECT StockQuantity FROM Products WHERE ProductID=?', [id]);
    const oldQty = old[0]?.StockQuantity || 0;
    const newQty = newQuantity!=null ? parseInt(newQuantity) : oldQty + (parseInt(adjustment)||0);
    if (newQty < 0) return fail(res, 'Stock cannot go below 0', 400);
    await pool.execute('UPDATE Products SET StockQuantity=?,UpdatedAt=NOW() WHERE ProductID=?', [newQty, id]);
    await pool.execute('INSERT INTO StockAdjustments(ProductID,OldQuantity,NewQuantity,Reason,AdjustedBy) VALUES(?,?,?,?,?)', [id,oldQty,newQty,reason||'Manual',req.user.id]);
    ok(res, { oldQty, newQty, message:'Stock updated' });
  })
);

router.delete('/products/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await pool.execute('UPDATE Products SET IsActive=false,UpdatedAt=NOW() WHERE ProductID=?', [toInt(req.params.id)]);
    ok(res, { message:'Product deactivated' });
  })
);

// ══ INVENTORY ═══════════════════════════════════════════════

router.get('/inventory', authenticate, adminOnly, wrap(async (req,res) => {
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


router.get('/inventory/alerts/all', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT p.ProductID,p.Name,p.SKU,p.Brand,c.CategoryName,p.StockQuantity,p.ReorderLevel,
            CASE WHEN p.StockQuantity=0 THEN 'out_of_stock' ELSE 'low_stock' END AS AlertType
     FROM Products p LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
     WHERE p.IsActive=true AND p.StockQuantity<=p.ReorderLevel ORDER BY p.StockQuantity ASC`
  );
  ok(res, rows);
}));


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


router.get('/inventory/summary', authenticate, adminOnly, wrap(async (req,res) => {
  const [result] = await pool.execute(`
    SELECT 
      COUNT(DISTINCT p.productid) AS totalskus,
      SUM(p.stockquantity) AS totalunits,
      SUM(CASE WHEN p.stockquantity > p.reorderlevel THEN 1 ELSE 0 END) AS instock,
      SUM(CASE WHEN p.stockquantity <= p.reorderlevel AND p.stockquantity > 0 THEN 1 ELSE 0 END) AS lowstock,
      SUM(CASE WHEN p.stockquantity = 0 THEN 1 ELSE 0 END) AS outofstock,
      SUM(p.stockquantity * COALESCE(p.costprice, 0)) AS totalstockvalue
    FROM products p WHERE p.isactive = true
  `);
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { summary: row || {} });
}));

router.get('/inventory/alerts', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(`
    SELECT p.productid, p.name, p.sku, p.stockquantity, p.reorderlevel
    FROM products p 
    WHERE p.isactive=true AND p.stockquantity <= p.reorderlevel 
    ORDER BY p.stockquantity ASC LIMIT 20
  `);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);
}));

router.get('/inventory/suppliers/all', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(`
    SELECT s.supplierid, s.companyname, s.contactemail, s.city, s.leadtimedays,
           COUNT(p.productid) AS activeproducts
    FROM suppliers s
    LEFT JOIN products p ON p.supplierid = s.supplierid AND p.isactive = true
    WHERE s.isactive = true
    GROUP BY s.supplierid, s.companyname, s.contactemail, s.city, s.leadtimedays
    ORDER BY s.companyname ASC
  `);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);
}));

router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  const [result] = await pool.execute(
    `INSERT INTO suppliers(companyname, contactemail, city, gstnumber, leadtimedays)
     VALUES(?, ?, ?, ?, ?) RETURNING supplierid`,
    [companyName, contactEmail || null, city || null, gstNumber || null, leadTimeDays || 7]
  );
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { supplierid: row?.supplierid });
}));

router.get('/inventory/purchase-orders', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, { purchaseOrders: [] }); 
}));

router.get('/inventory/reorder-suggestions', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, { suggestions: [] }); 
}));

router.get('/inventory/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const [rows] = await pool.execute(
      `SELECT p.*,c.CategoryName,
              (SELECT JSON_ARRAYAGG(JSON_OBJECT('adj',sa.NewQuantity-sa.OldQuantity,'reason',sa.Reason,'at',sa.AdjustedAt)) FROM StockAdjustments sa WHERE sa.ProductID=p.ProductID ORDER BY sa.AdjustedAt DESC LIMIT 10) AS History
       FROM Products p LEFT JOIN Categories c ON c.CategoryID=p.CategoryID WHERE p.ProductID=?`,
      [toInt(req.params.id)]
    );
    if (!rows.length) return fail(res, 'Product not found', 404);
    ok(res, rows[0]);
  })
);

router.post('/inventory', authenticate, adminOnly, wrap(async (req,res) => {
  const { productID, stockQuantity, reorderLevel } = req.body;
  await pool.execute('UPDATE Products SET StockQuantity=?,ReorderLevel=COALESCE(?,ReorderLevel),UpdatedAt=NOW() WHERE ProductID=?', [stockQuantity, reorderLevel||null, productID]);
  ok(res, { message:'Inventory updated' });
}));

router.put('/inventory/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { StockQuantity, ReorderLevel } = req.body;
    await pool.execute('UPDATE Products SET StockQuantity=COALESCE(?,StockQuantity),ReorderLevel=COALESCE(?,ReorderLevel),UpdatedAt=NOW() WHERE ProductID=?',
      [StockQuantity!=null?StockQuantity:null, ReorderLevel!=null?ReorderLevel:null, toInt(req.params.id)]);
    ok(res, { message:'Inventory updated' });
  })
);

module.exports = router;
