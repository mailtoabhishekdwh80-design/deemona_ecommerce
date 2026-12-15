// routes/catalogue.js — Categories + Products (PostgreSQL).
// Rows are plain objects with lowercase keys (same as the rest of the API). Counts are cast to int.
// The old /inventory/* routes that used to live here were exact duplicates of routes/inventory.js (which is mounted first and
// answers them), so they were removed; only POST /inventory and PUT /inventory/:id, which inventory.js does not have, remain.
'use strict';
const router = require('express').Router();
const { body, param } = require('express-validator');
const pool   = require('../config/db');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');

const one = async (sql, params) => (await query(sql, params))[0];
const bool = v => v === true || v === 'true' || v === 1 || v === '1';
const num = v => (v === undefined || v === null || v === '' ? null : Number(v));
const tagText = t => (Array.isArray(t) ? t.join(',') : t == null || t === '' ? null : String(t));
const isDup = e => e && e.code === '23505';

// ══ CATEGORIES ══════════════════════════════════════════════

router.get('/categories', wrap(async (req, res) => {
  const where = req.query.includeInactive === 'true' ? '1=1' : 'c.IsActive=true';
  ok(res, await query(
    `SELECT c.CategoryID, c.CategoryName, c.Description, c.ParentID, c.IsActive,
            pc.CategoryName AS ParentName, COUNT(p.ProductID)::int AS ProductCount
     FROM Categories c
     LEFT JOIN Categories pc ON pc.CategoryID=c.ParentID
     LEFT JOIN Products   p  ON p.CategoryID=c.CategoryID AND p.IsActive=true
     WHERE ${where}
     GROUP BY c.CategoryID, c.CategoryName, c.Description, c.ParentID, c.IsActive, pc.CategoryName
     ORDER BY c.CategoryName`));
}));

router.get('/categories/:id', [param('id').isInt()], validate, wrap(async (req, res) => {
  const row = await one(
    `SELECT c.*, (SELECT pc.CategoryName FROM Categories pc WHERE pc.CategoryID=c.ParentID) AS ParentName,
            (SELECT COUNT(*)::int FROM Products p WHERE p.CategoryID=c.CategoryID AND p.IsActive=true) AS ProductCount
     FROM Categories c WHERE c.CategoryID=?`, [toInt(req.params.id)]);
  if (!row) return fail(res, 'Category not found', 404);
  ok(res, row);
}));

router.get('/categories/:id/products', [param('id').isInt()], validate, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const { sort = 'relevance' } = req.query;
  const sortMap = { price_asc: 'p.Price ASC', price_desc: 'p.Price DESC', rating: 'p.AverageRating DESC', newest: 'p.CreatedAt DESC' };
  const orderBy = sortMap[sort] || 'p.IsFeatured DESC, p.ViewsCount DESC';
  const id = toInt(req.params.id);
  const total = (await one('SELECT COUNT(*)::int AS total FROM Products p WHERE p.CategoryID=? AND p.IsActive=true', [id])).total;
  const rows = await query(
    `SELECT p.ProductID, p.Name, p.Price, p.MRP, p.AverageRating, p.ReviewsCount, p.StockQuantity, p.IsFeatured, p.ImageURLs,
            CASE WHEN p.MRP>0 THEN ROUND((p.MRP-p.Price)*100.0/p.MRP,0) ELSE 0 END AS DiscountPct
     FROM Products p WHERE p.CategoryID=? AND p.IsActive=true ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [id, limit, offset]);
  ok(res, { products: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

router.post('/categories', authenticate, adminOnly, [body('categoryName').notEmpty().trim()], validate,
  wrap(async (req, res) => {
    const { categoryName, description } = req.body;
    const parent = req.body.parentCategoryID ?? req.body.parentID ?? null;
    try {
      const row = await one('INSERT INTO Categories(CategoryName, Description, ParentID) VALUES(?,?,?) RETURNING CategoryID',
        [categoryName, description || null, parent || null]);
      ok(res, { categoryID: row.categoryid, message: 'Category created' }, 201);
    } catch (e) { if (isDup(e)) return fail(res, 'A category with this name already exists', 409); throw e; }
  })
);

router.put('/categories/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const { categoryName, description, isActive } = req.body;
    const parent = req.body.parentCategoryID ?? req.body.parentID ?? null;
    try {
      const upd = await query(
        `UPDATE Categories SET CategoryName=COALESCE(?,CategoryName), Description=COALESCE(?,Description),
           IsActive=COALESCE(?::boolean,IsActive), ParentID=COALESCE(?::int,ParentID), UpdatedAt=NOW()
         WHERE CategoryID=? RETURNING CategoryID`,
        [categoryName || null, description || null, isActive != null ? bool(isActive) : null, parent || null, toInt(req.params.id)]);
      if (!upd.length) return fail(res, 'Category not found', 404);
      ok(res, { message: 'Category updated' });
    } catch (e) { if (isDup(e)) return fail(res, 'A category with this name already exists', 409); throw e; }
  })
);

router.delete('/categories/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const upd = await query('UPDATE Categories SET IsActive=false, UpdatedAt=NOW() WHERE CategoryID=? RETURNING CategoryID', [toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Category not found', 404);
    ok(res, { message: 'Category deactivated' });
  })
);

// ══ PRODUCTS ════════════════════════════════════════════════

// The admin product form sends PascalCase field names (Name, Price, CategoryID ...); the API's documented names are camelCase.
// Accept both: copy a PascalCase field to its camelCase name when the camelCase one was not sent.
const FIELD_ALIASES = { Name: 'name', Description: 'description', SKU: 'sku', Brand: 'brand', CategoryID: 'categoryID', SupplierID: 'supplierID',
  Price: 'price', MRP: 'mrp', CostPrice: 'costPrice', StockQuantity: 'stockQuantity', ReorderLevel: 'reorderLevel', Weight: 'weight',
  Dimensions: 'dimensions', Tags: 'tags', IsFeatured: 'isFeatured', ShowPublicly: 'showPublicly', IsActive: 'isActive', ImageURLs: 'imageURLs', Model3D: 'model3D' };
const normalizeProductBody = (req, res, next) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  for (const [from, to] of Object.entries(FIELD_ALIASES)) if (b[from] !== undefined && b[to] === undefined) b[to] = b[from];
  req.body = b;
  next();
};

// Image list from the request: an array, or a JSON string of an array. Only http(s) links, at most 10, each under 500 characters.
// Returns the JSON text to store, null when none was sent, or false when the value is invalid.
function imageJson(v) {
  if (v === undefined || v === null || v === '') return null;
  let arr = v;
  if (typeof v === 'string') { try { arr = JSON.parse(v); } catch { return false; } }
  if (!Array.isArray(arr) || arr.length > 10) return false;
  if (!arr.every(u => typeof u === 'string' && u.length <= 500 && /^https?:\/\//i.test(u))) return false;
  return JSON.stringify(arr);
}

// 3D model link (a .glb file). undefined = not sent (leave as is), null = clear it, string = valid https link, false = invalid.
function modelUrl(v) {
  if (v === undefined) return undefined;
  if (v === null || (typeof v === 'string' && v.trim() === '')) return null;
  if (typeof v !== 'string' || v.length > 500) return false;
  const u = v.trim();
  return /^https:\/\/[^\s]+\.glb(\?[^\s]*)?$/i.test(u) ? u : false;
}

// True only for a valid, non-revoked-agnostic admin token. A customer or missing token is simply "not admin".
function isAdminToken(req) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return false;
  try {
    const u = require('jsonwebtoken').verify(h.slice(7), process.env.JWT_SECRET || 'deemona-change-in-production');
    return !!u.role && u.role !== 'customer' && !u.scope;     // a setup-only (two-factor pending) token is not an admin session
  } catch { return false; }
}

router.get('/products', wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const { search, category, minPrice, maxPrice, minRating, inStock, featured, brand, sort = 'relevance' } = req.query;
  // Admins may look past the storefront rules: ?status=inactive (switched off), ?status=all (everything incl. hidden).
  // Anyone else asking for it just gets the normal public list, so this never leaks hidden products.
  const adminView = isAdminToken(req) && ['inactive', 'all'].includes(req.query.status) ? req.query.status : null;
  const where = adminView === 'all' ? ['1=1'] : adminView === 'inactive' ? ['p.isactive=false'] : ['p.isactive=true', '(p.showpublicly=true OR p.showpublicly IS NULL)']; const params = [];

  if (search)   { where.push('(p.name ILIKE ? OR p.description ILIKE ? OR p.brand ILIKE ? OR p.tags ILIKE ?)'); const q = `%${search}%`; params.push(q, q, q, q); }
  if (category) { where.push('(c.categoryname=? OR p.categoryid=(SELECT categoryid FROM categories WHERE categoryname=? LIMIT 1))'); params.push(category, category); }
  if (minPrice) { where.push('p.price>=?'); params.push(parseFloat(minPrice)); }
  if (maxPrice) { where.push('p.price<=?'); params.push(parseFloat(maxPrice)); }
  if (minRating){ where.push('p.averagerating>=?'); params.push(parseFloat(minRating)); }
  if (inStock === 'true') where.push('p.stockquantity>0');
  if (featured === 'true') where.push('p.isfeatured=true');
  if (brand)    { where.push('p.brand ILIKE ?'); params.push(`%${brand}%`); }

  const sortMap = { price_asc: 'p.price ASC', price_desc: 'p.price DESC', rating: 'p.averagerating DESC', newest: 'p.createdat DESC', relevance: 'p.isfeatured DESC,p.viewscount DESC' };
  const orderBy = sortMap[sort] || 'p.isfeatured DESC,p.viewscount DESC';

  const total = (await one(`SELECT COUNT(*)::int AS total FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' AND ')}`, params)).total;
  const rows = await query(
    `SELECT p.productid,p.categoryid,p.supplierid,p.name,p.description,p.price,p.mrp,p.brand,p.sku,
            p.averagerating,p.reviewscount,p.stockquantity,p.isfeatured,p.isactive,p.imageurls,
            c.categoryname,
            CASE WHEN p.mrp>0 THEN ROUND((p.mrp-p.price)*100.0/p.mrp,0) ELSE 0 END AS discountpct
     FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
     WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
  ok(res, { products: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

// Public product page. Cost price, reserved stock and the supplier are internal and are NOT returned.
router.get('/products/:id', [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const row = await one(
    `SELECT p.*, c.CategoryName FROM Products p LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
     WHERE p.ProductID=? AND p.IsActive=true`, [id]);
  if (!row) return fail(res, 'Product not found', 404);
  query('UPDATE Products SET ViewsCount=COALESCE(ViewsCount,0)+1 WHERE ProductID=?', [id]).catch(() => {});
  const related = await query(
    `SELECT ProductID, Name, Price, MRP, AverageRating, ReviewsCount, StockQuantity, ImageURLs
     FROM Products WHERE CategoryID=? AND ProductID<>? AND IsActive=true AND (ShowPublicly=true OR ShowPublicly IS NULL)
     ORDER BY AverageRating DESC LIMIT 6`, [row.categoryid, id]);
  const { costprice, reservedqty, supplierid, ...publicRow } = row;
  ok(res, { ...publicRow, related });
}));

router.get('/products/:id/reviews', [param('id').isInt()], validate, wrap(async (req, res) => {
  ok(res, await query(
    `SELECT r.*, CONCAT(c.FirstName,' ',c.LastName) AS CustomerName
     FROM Reviews r LEFT JOIN Customers c ON c.CustomerID=r.CustomerID
     WHERE r.ProductID=? AND COALESCE(r.ModerationStatus,'approved')='approved' ORDER BY r.ReviewDate DESC NULLS LAST`, [toInt(req.params.id)]));
}));

router.get('/products/:id/price-history', [param('id').isInt()], validate, wrap(async (req, res) => {
  ok(res, await query(
    'SELECT OldPrice, NewPrice, ChangedAt, ChangeReason FROM ProductPriceHistory WHERE ProductID=? ORDER BY ChangedAt DESC LIMIT 30',
    [toInt(req.params.id)]));
}));

router.post('/products', authenticate, adminOnly, normalizeProductBody,
  [body('name').notEmpty(), body('price').isFloat({ min: 0 }), body('categoryID').isInt()], validate,
  wrap(async (req, res) => {
    const { name, description, sku, brand, categoryID, supplierID, price, mrp, costPrice, stockQuantity, reorderLevel, weight, dimensions, tags, isFeatured, showPublicly } = req.body;
    const images = imageJson(req.body.imageURLs);
    if (images === false) return fail(res, 'Images must be a list of up to 10 http(s) links', 422);
    const model = modelUrl(req.body.model3D);
    if (model === false) return fail(res, '3D model must be an https link to a .glb file', 422);
    try {
      const row = await one(
        `INSERT INTO Products(Name,Description,SKU,Brand,CategoryID,SupplierID,Price,MRP,CostPrice,StockQuantity,ReorderLevel,Weight,Dimensions,Tags,IsFeatured,ShowPublicly,ImageURLs,IsActive)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,true) RETURNING ProductID`,
        [name, description || null, sku || null, brand || null, categoryID, supplierID || null, price, mrp || price, costPrice || null,
         stockQuantity || 0, reorderLevel || 10, weight || null, dimensions || null, tagText(tags), bool(isFeatured), showPublicly !== false, images]);
      if (model) await query('UPDATE Products SET Model3D=? WHERE ProductID=?', [model, row.productid]);
      ok(res, { productID: row.productid, message: 'Product created' }, 201);
    } catch (e) { if (isDup(e)) return fail(res, 'A product with this SKU already exists', 409); throw e; }
  })
);

router.put('/products/:id', authenticate, adminOnly, normalizeProductBody, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const old = await one('SELECT Price FROM Products WHERE ProductID=?', [id]);
    if (!old) return fail(res, 'Product not found', 404);
    const { name, description, sku, brand, categoryID, price, mrp, costPrice, stockQuantity, reorderLevel, tags, isFeatured, isActive, showPublicly } = req.body;
    const images = imageJson(req.body.imageURLs);
    if (images === false) return fail(res, 'Images must be a list of up to 10 http(s) links', 422);
    const model = modelUrl(req.body.model3D);
    if (model === false) return fail(res, '3D model must be an https link to a .glb file', 422);
    try {
      await query(
        `UPDATE Products SET
           Name=COALESCE(?,Name), Description=COALESCE(?,Description), SKU=COALESCE(?,SKU), Brand=COALESCE(?,Brand),
           CategoryID=COALESCE(?::int,CategoryID), Price=COALESCE(?::numeric,Price), MRP=COALESCE(?::numeric,MRP), CostPrice=COALESCE(?::numeric,CostPrice),
           StockQuantity=COALESCE(?::int,StockQuantity), ReorderLevel=COALESCE(?::int,ReorderLevel), Tags=COALESCE(?,Tags),
           IsFeatured=COALESCE(?::boolean,IsFeatured), IsActive=COALESCE(?::boolean,IsActive), ShowPublicly=COALESCE(?::boolean,ShowPublicly), ImageURLs=COALESCE(?,ImageURLs), UpdatedAt=NOW()
         WHERE ProductID=?`,
        [name || null, description || null, sku || null, brand || null, categoryID || null, num(price), num(mrp), num(costPrice),
         num(stockQuantity), num(reorderLevel), tagText(tags),
         isFeatured != null ? bool(isFeatured) : null, isActive != null ? bool(isActive) : null, showPublicly != null ? bool(showPublicly) : null, images, id]);
      if (model !== undefined) await query('UPDATE Products SET Model3D=? WHERE ProductID=?', [model, id]);
    } catch (e) { if (isDup(e)) return fail(res, 'A product with this SKU already exists', 409); throw e; }
    if (num(price) != null && num(price) !== Number(old.price)) {
      await query('INSERT INTO ProductPriceHistory(ProductID,OldPrice,NewPrice,ChangeReason,ChangedBy) VALUES(?,?,?,?,?)',
        [id, old.price, num(price), 'Admin update', req.user.id]).catch(e => console.error('[price history]', e.message));
    }
    ok(res, { message: 'Product updated' });
  })
);

router.patch('/products/:id/stock', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const { adjustment, reason, newQuantity } = req.body;
    const id = toInt(req.params.id);
    const conn = await pool.getConnection();
    const c = conn.getClient();
    try {
      await c.query('BEGIN');
      const old = (await c.query('SELECT StockQuantity FROM Products WHERE ProductID=$1 FOR UPDATE', [id])).rows[0];
      if (!old) { await c.query('ROLLBACK'); return fail(res, 'Product not found', 404); }
      const oldQty = Number(old.stockquantity) || 0;
      const newQty = newQuantity != null ? parseInt(newQuantity, 10) : oldQty + (parseInt(adjustment, 10) || 0);
      if (!Number.isInteger(newQty) || newQty < 0) { await c.query('ROLLBACK'); return fail(res, 'Stock cannot go below 0', 400); }
      await c.query('UPDATE Products SET StockQuantity=$1, UpdatedAt=NOW() WHERE ProductID=$2', [newQty, id]);
      await c.query('INSERT INTO StockAdjustments(ProductID,OldQuantity,NewQuantity,Reason,AdjustedBy) VALUES($1,$2,$3,$4,$5)', [id, oldQty, newQty, reason || 'Manual', req.user.id]);
      await c.query('COMMIT');
      ok(res, { oldQty, newQty, message: 'Stock updated' });
    } catch (e) { try { await c.query('ROLLBACK'); } catch { /* connection gone */ } throw e; }
    finally { conn.release(); }
  })
);

router.delete('/products/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const upd = await query('UPDATE Products SET IsActive=false, UpdatedAt=NOW() WHERE ProductID=? RETURNING ProductID', [toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Product not found', 404);
    ok(res, { message: 'Product deactivated' });
  })
);

// ══ INVENTORY (only the two writes routes/inventory.js does not provide) ════════════

router.post('/inventory', authenticate, adminOnly, wrap(async (req, res) => {
  const { productID, stockQuantity, reorderLevel } = req.body;
  const upd = await query('UPDATE Products SET StockQuantity=?, ReorderLevel=COALESCE(?::int,ReorderLevel), UpdatedAt=NOW() WHERE ProductID=? RETURNING ProductID',
    [stockQuantity, reorderLevel || null, productID]);
  if (!upd.length) return fail(res, 'Product not found', 404);
  ok(res, { message: 'Inventory updated' });
}));

router.put('/inventory/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const stock = num(req.body.stockQuantity ?? req.body.StockQuantity), reorder = num(req.body.reorderLevel ?? req.body.ReorderLevel);
  const upd = await query('UPDATE Products SET StockQuantity=COALESCE(?::int,StockQuantity), ReorderLevel=COALESCE(?::int,ReorderLevel), UpdatedAt=NOW() WHERE ProductID=? RETURNING ProductID',
    [stock, reorder, toInt(req.params.id)]);
  if (!upd.length) return fail(res, 'Product not found', 404);
  ok(res, { message: 'Inventory updated' });
}));

module.exports = router;
