// routes/inventory.js — Inventory management for Deemona (PostgreSQL).
// Stock overview/alerts/valuation, per-product stock changes, suppliers, adjustment history, reports, reorder suggestions.
// Rows are plain objects with lowercase keys; counts/sums of integers are cast to int so the JSON carries numbers.
// NOTE: the Purchase Orders section (SECTION 4) is deliberately left exactly as it was — its tables do not match the
// code and need their own audit. It is kept at the end of the stock routes, after '/:id', as before.
'use strict';
const router  = require('express').Router();
const { body, param } = require('express-validator');
const pool    = require('../config/db');
const { query } = require('../services/sql');
const {
  ok, fail, wrap, paginate, validate,
  authenticate, adminOnly, toInt
} = require('../middleware');

const one = async (sql, params) => (await query(sql, params))[0];
const pagesOf = (total, limit) => Math.ceil(total / limit);
const daysParam = (v, dflt) => Math.min(730, Math.max(1, parseInt(v, 10) || dflt));

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 1 — STOCK OVERVIEW & ALERTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/inventory — products with stock status, filterable by category, status, search
router.get('/', authenticate, adminOnly, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const { search, category, status, supplier, sort = 'stock_asc' } = req.query;

  const where  = ['p.IsActive=true'];
  const params = [];

  if (search) {
    where.push('(p.Name ILIKE ? OR p.SKU ILIKE ? OR p.Brand ILIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q);
  }
  if (category) { where.push('c.CategoryName=?'); params.push(category); }
  if (supplier) { where.push('p.SupplierID=?');   params.push(toInt(supplier)); }
  if (status === 'out_of_stock')  { where.push('p.StockQuantity=0'); }
  if (status === 'low_stock')     { where.push('p.StockQuantity>0 AND p.StockQuantity<=p.ReorderLevel'); }
  if (status === 'in_stock')      { where.push('p.StockQuantity>p.ReorderLevel'); }
  if (status === 'overstock')     { where.push('p.StockQuantity>p.ReorderLevel*5'); }

  const sortMap = {
    stock_asc:   'p.StockQuantity ASC',
    stock_desc:  'p.StockQuantity DESC',
    name:        'p.Name ASC',
    sku:         'p.SKU ASC',
    value_desc:  '(p.StockQuantity * COALESCE(p.CostPrice,0)) DESC',
    updated:     'p.UpdatedAt DESC',
  };
  const orderBy = sortMap[sort] || 'p.StockQuantity ASC';

  const total = (await one(
    `SELECT COUNT(*)::int AS total FROM Products p
       LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
      WHERE ${where.join(' AND ')}`, params)).total;

  const rows = await query(
    `SELECT
       p.ProductID, p.Name, p.SKU, p.Brand,
       c.CategoryName,
       s.Name AS SupplierName,
       p.StockQuantity, p.ReorderLevel, COALESCE(p.ReservedQty,0) AS ReservedQty,
       (p.StockQuantity - COALESCE(p.ReservedQty,0)) AS AvailableQty,
       p.CostPrice, p.Price,
       (p.StockQuantity * COALESCE(p.CostPrice,0)) AS StockValue,
       p.Weight, p.UpdatedAt,
       CASE
         WHEN p.StockQuantity = 0                              THEN 'out_of_stock'
         WHEN p.StockQuantity <= p.ReorderLevel                THEN 'low_stock'
         WHEN p.StockQuantity > p.ReorderLevel * 5             THEN 'overstock'
         ELSE 'in_stock'
       END AS StockStatus
     FROM Products p
     LEFT JOIN Categories c  ON c.CategoryID  = p.CategoryID
     LEFT JOIN Suppliers   s  ON s.SupplierID  = p.SupplierID
     WHERE ${where.join(' AND ')}
     ORDER BY ${orderBy}
     LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );

  ok(res, { inventory: rows, pagination: { total, page, limit, pages: pagesOf(total, limit) } });
}));

// GET /api/inventory/summary — counts by status, total stock value, top-value products, recent adjustments
router.get('/summary', authenticate, adminOnly, wrap(async (req, res) => {
  const summary = await one(`
    SELECT
      COUNT(*)::int                                              AS totalSKUs,
      COALESCE(SUM(StockQuantity),0)::int                        AS totalUnits,
      COALESCE(SUM(StockQuantity * COALESCE(CostPrice,0)),0)     AS totalStockValue,
      COUNT(*) FILTER (WHERE StockQuantity = 0)::int             AS outOfStock,
      COUNT(*) FILTER (WHERE StockQuantity > 0 AND StockQuantity <= ReorderLevel)::int AS lowStock,
      COUNT(*) FILTER (WHERE StockQuantity > ReorderLevel)::int  AS inStock,
      COUNT(*) FILTER (WHERE StockQuantity > ReorderLevel*5)::int AS overstock
    FROM Products WHERE IsActive=true
  `);

  const topValue = await query(`
    SELECT p.Name, p.SKU, p.StockQuantity,
           (p.StockQuantity * p.CostPrice) AS StockValue,
           c.CategoryName
    FROM Products p
    LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
    WHERE p.IsActive=true AND p.CostPrice > 0
    ORDER BY StockValue DESC LIMIT 5
  `);

  const recentAdjustments = await query(`
    SELECT sa.*, p.Name AS ProductName, p.SKU
    FROM StockAdjustments sa
    JOIN Products p ON p.ProductID=sa.ProductID
    ORDER BY sa.AdjustedAt DESC LIMIT 10
  `);

  ok(res, { summary, topValue, recentAdjustments });
}));

// GET /api/inventory/alerts (also /alerts/all, which is what the admin client calls)
const alertsHandler = wrap(async (req, res) => {
  ok(res, await query(`
    SELECT
      p.ProductID, p.Name, p.SKU, p.Brand,
      c.CategoryName,
      s.Name AS SupplierName,
      s.Email AS SupplierEmail,
      p.StockQuantity, p.ReorderLevel,
      CASE
        WHEN p.StockQuantity = 0               THEN 'out_of_stock'
        WHEN p.StockQuantity <= p.ReorderLevel THEN 'low_stock'
      END AS AlertType,
      (p.ReorderLevel * 2 - p.StockQuantity) AS SuggestedOrderQty,
      p.CostPrice,
      (p.ReorderLevel * 2 - p.StockQuantity) * COALESCE(p.CostPrice,0) AS EstimatedCost
    FROM Products p
    LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
    LEFT JOIN Suppliers   s ON s.SupplierID=p.SupplierID
    WHERE p.IsActive=true AND p.StockQuantity <= p.ReorderLevel
    ORDER BY p.StockQuantity ASC
  `));
});
router.get('/alerts', authenticate, adminOnly, alertsHandler);
router.get('/alerts/all', authenticate, adminOnly, alertsHandler);

// GET /api/inventory/valuation — stock valuation by category
router.get('/valuation', authenticate, adminOnly, wrap(async (req, res) => {
  const byCategory = await query(`
    SELECT
      c.CategoryName,
      COUNT(p.ProductID)::int              AS ProductCount,
      COALESCE(SUM(p.StockQuantity),0)::int AS TotalUnits,
      COALESCE(SUM(p.StockQuantity * COALESCE(p.CostPrice,0)),0)  AS CostValue,
      COALESCE(SUM(p.StockQuantity * p.Price),0)                  AS RetailValue,
      COALESCE(SUM(p.StockQuantity * (p.Price - COALESCE(p.CostPrice,0))),0) AS PotentialProfit
    FROM Products p
    LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
    WHERE p.IsActive=true
    GROUP BY c.CategoryID, c.CategoryName
    ORDER BY CostValue DESC
  `);

  const totals = await one(`
    SELECT
      COALESCE(SUM(StockQuantity * COALESCE(CostPrice,0)),0)  AS TotalCostValue,
      COALESCE(SUM(StockQuantity * Price),0)                  AS TotalRetailValue,
      COALESCE(SUM(StockQuantity * (Price - COALESCE(CostPrice,0))),0) AS TotalPotentialProfit,
      COALESCE(SUM(StockQuantity),0)::int                     AS TotalUnits
    FROM Products WHERE IsActive=true
  `);

  ok(res, { byCategory, totals });
}));

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 5 — STOCK ADJUSTMENTS HISTORY  (declared before '/:id' so it is not read as an id)
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/inventory/adjustments
router.get('/adjustments', authenticate, adminOnly, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const { productID, from, to } = req.query;
  const where  = ['1=1'];
  const params = [];

  if (productID) { where.push('sa.ProductID=?'); params.push(toInt(productID)); }
  if (from)      { where.push('sa.AdjustedAt>=?'); params.push(from); }
  if (to)        { where.push('sa.AdjustedAt<=?'); params.push(to + ' 23:59:59'); }

  const total = (await one(`SELECT COUNT(*)::int AS total FROM StockAdjustments sa WHERE ${where.join(' AND ')}`, params)).total;

  const rows = await query(`
    SELECT sa.*, p.Name AS ProductName, p.SKU, c.CategoryName, au.Email AS AdjustedByEmail
    FROM StockAdjustments sa
    JOIN Products    p  ON p.ProductID  = sa.ProductID
    LEFT JOIN Categories c  ON c.CategoryID  = p.CategoryID
    LEFT JOIN AdminUsers au ON au.AdminID    = sa.AdjustedBy
    WHERE ${where.join(' AND ')}
    ORDER BY sa.AdjustedAt DESC
    LIMIT ${Number(limit)} OFFSET ${Number(offset)}
  `, params);

  ok(res, { adjustments: rows, pagination: { total, page, limit, pages: pagesOf(total, limit) } });
}));

// GET /api/inventory/reorder-suggestions — based on the last 30 days of sales (declared before '/:id')
router.get('/reorder-suggestions', authenticate, adminOnly, wrap(async (req, res) => {
  const rows = await query(`
    SELECT
      p.ProductID, p.Name, p.SKU, p.Brand, c.CategoryName,
      s.Name AS SupplierName, s.Email AS SupplierEmail, s.LeadTimeDays,
      p.StockQuantity AS CurrentStock,
      p.ReorderLevel,
      COALESCE(SUM(oi.Quantity), 0)::int AS SoldLast30Days,
      ROUND(COALESCE(SUM(oi.Quantity), 0) / 30.0, 2) AS DailyVelocity,
      CASE
        WHEN COALESCE(SUM(oi.Quantity), 0) = 0 THEN 999
        ELSE ROUND(p.StockQuantity / GREATEST(COALESCE(SUM(oi.Quantity), 0)/30.0, 0.1), 0)
      END AS DaysOfStockLeft,
      GREATEST(
        p.ReorderLevel * 2 - p.StockQuantity,
        ROUND(COALESCE(SUM(oi.Quantity), 0) / 30.0 * COALESCE(s.LeadTimeDays, 7) * 1.5, 0)
      ) AS SuggestedOrderQty,
      p.CostPrice,
      GREATEST(
        p.ReorderLevel * 2 - p.StockQuantity,
        ROUND(COALESCE(SUM(oi.Quantity), 0) / 30.0 * COALESCE(s.LeadTimeDays, 7) * 1.5, 0)
      ) * COALESCE(p.CostPrice,0) AS EstimatedCost
    FROM Products p
    LEFT JOIN Categories c  ON c.CategoryID = p.CategoryID
    LEFT JOIN Suppliers   s  ON s.SupplierID  = p.SupplierID
    LEFT JOIN OrderItems  oi ON oi.ProductID  = p.ProductID
      AND oi.CreatedAt >= NOW() - INTERVAL '30 days'
    WHERE p.IsActive=true AND p.StockQuantity <= p.ReorderLevel * 1.5
    GROUP BY p.ProductID, c.CategoryName, s.Name, s.Email, s.LeadTimeDays
    ORDER BY DaysOfStockLeft ASC
    LIMIT 50
  `);

  ok(res, { suggestions: rows, generatedAt: new Date() });
}));

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 3 — SUPPLIERS (declared before '/:id' routes for clarity)
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/inventory/suppliers/all
router.get('/suppliers/all', authenticate, adminOnly, wrap(async (req, res) => {
  const { search } = req.query;
  const where  = ['COALESCE(s.isactive,true)=true'];
  const params = [];

  if (search) {
    where.push('(s.name ILIKE ? OR s.email ILIKE ? OR s.city ILIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q);
  }

  ok(res, await query(`
    SELECT s.supplierid, s.name, s.email, s.phone, s.city, s.country,
           COUNT(p.productid)::int AS productcount,
           COALESCE(SUM(p.stockquantity),0)::int AS totalstock,
           COALESCE(SUM(p.stockquantity * p.costprice),0) AS totalstockvalue
    FROM suppliers s
    LEFT JOIN products p ON p.supplierid=s.supplierid AND p.isactive=true
    WHERE ${where.join(' AND ')}
    GROUP BY s.supplierid, s.name, s.email, s.phone, s.city, s.country
    ORDER BY s.name
  `, params));
}));

// GET /api/inventory/suppliers/:id
router.get('/suppliers/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const supplier = await one(
      'SELECT supplierid, name AS companyname, email AS contactemail, city, phone, country, isactive, createdat FROM suppliers WHERE supplierid=? AND COALESCE(isactive,true)=true', [toInt(req.params.id)]
    );
    if (!supplier) return fail(res, 'Supplier not found', 404);

    const products = await query(`
      SELECT ProductID, Name, SKU, StockQuantity, ReorderLevel, CostPrice, Price
      FROM Products WHERE SupplierID=? AND IsActive=true ORDER BY Name
    `, [toInt(req.params.id)]);

    ok(res, { ...supplier, products });
  })
);

// POST /api/inventory/suppliers
router.post('/suppliers', authenticate, adminOnly,
  [body('companyName').notEmpty().trim()],
  validate,
  wrap(async (req, res) => {
    const { companyName, contactName, contactEmail, contactPhone, address, city, country = 'India', gstNumber, paymentTerms, leadTimeDays, notes } = req.body;

    // name/email/phone/address/city/country are the base columns; the contact/GST/terms columns come from migration phase3.
    const created = await one(`
      INSERT INTO suppliers (name, companyname, contactname, email, phone, contactphone, address, city, country, gstnumber, paymentterms, leadtimedays, notes, isactive)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,true) RETURNING supplierid
    `, [companyName, companyName, contactName||null, contactEmail||null, contactPhone||null, contactPhone||null, address||null, city||null, country,
        gstNumber||null, paymentTerms||null, leadTimeDays ? parseInt(leadTimeDays, 10) : 7, notes||null]);

    ok(res, { supplierID: created.supplierid, message: 'Supplier created' }, 201);
  })
);

// PUT /api/inventory/suppliers/:id
router.put('/suppliers/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const { companyName, contactName, contactEmail, contactPhone, address, city, country, gstNumber, paymentTerms, leadTimeDays, notes, isActive } = req.body;

    const upd = await query(`
      UPDATE suppliers SET
        name          = COALESCE(?,name),
        companyname   = COALESCE(?,companyname),
        contactname   = COALESCE(?,contactname),
        email         = COALESCE(?,email),
        phone         = COALESCE(?,phone),
        contactphone  = COALESCE(?,contactphone),
        address       = COALESCE(?,address),
        city          = COALESCE(?,city),
        country       = COALESCE(?,country),
        gstnumber     = COALESCE(?,gstnumber),
        paymentterms  = COALESCE(?,paymentterms),
        leadtimedays  = COALESCE(?::int,leadtimedays),
        notes         = COALESCE(?,notes),
        isactive      = COALESCE(?::boolean,isactive)
      WHERE supplierid=? RETURNING supplierid
    `, [companyName||null, companyName||null, contactName||null, contactEmail||null, contactPhone||null, contactPhone||null,
        address||null, city||null, country||null, gstNumber||null,
        paymentTerms||null, leadTimeDays||null, notes||null,
        isActive!=null?Boolean(isActive):null, toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Supplier not found', 404);

    ok(res, { message: 'Supplier updated' });
  })
);

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 6 — INVENTORY REPORTS
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/inventory/report/turnover — how fast products are selling
router.get('/report/turnover', authenticate, adminOnly, wrap(async (req, res) => {
  const days = daysParam(req.query.days, 30);

  const rows = await query(`
    SELECT
      p.ProductID, p.Name, p.SKU, p.Brand, c.CategoryName,
      p.StockQuantity AS CurrentStock,
      COALESCE(SUM(oi.Quantity), 0)::int AS UnitsSold,
      p.CostPrice,
      COALESCE(SUM(oi.Quantity), 0) * COALESCE(p.CostPrice,0) AS COGS,
      CASE
        WHEN p.StockQuantity = 0 THEN NULL
        ELSE ROUND(COALESCE(SUM(oi.Quantity), 0)::numeric / GREATEST(p.StockQuantity, 1), 2)
      END AS TurnoverRatio,
      CASE
        WHEN COALESCE(SUM(oi.Quantity), 0) = 0 THEN NULL
        ELSE ROUND(p.StockQuantity / (COALESCE(SUM(oi.Quantity), 0)::numeric / ?::int), 0)
      END AS DaysOfStockRemaining
    FROM Products p
    LEFT JOIN Categories c  ON c.CategoryID = p.CategoryID
    LEFT JOIN OrderItems  oi ON oi.ProductID = p.ProductID
      AND oi.CreatedAt >= NOW() - (?::int*INTERVAL '1 day')
    WHERE p.IsActive=true
    GROUP BY p.ProductID, c.CategoryName
    ORDER BY TurnoverRatio DESC NULLS LAST
  `, [days, days]);

  ok(res, { period: `${days} days`, rows });
}));

// GET /api/inventory/report/dead-stock — products with no sales in the period
router.get('/report/dead-stock', authenticate, adminOnly, wrap(async (req, res) => {
  const days = daysParam(req.query.days, 90);

  const rows = await query(`
    SELECT
      p.ProductID, p.Name, p.SKU, p.Brand, c.CategoryName,
      p.StockQuantity, p.ReorderLevel,
      p.CostPrice, (p.StockQuantity * COALESCE(p.CostPrice,0)) AS TiedUpCapital,
      p.CreatedAt AS AddedOn,
      FLOOR(EXTRACT(EPOCH FROM (NOW() - p.UpdatedAt)) / 86400)::int AS DaysSinceUpdate
    FROM Products p
    LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
    WHERE p.IsActive=true AND p.StockQuantity > 0
      AND p.ProductID NOT IN (
        SELECT DISTINCT oi.ProductID FROM OrderItems oi
        WHERE oi.CreatedAt >= NOW() - (?::int*INTERVAL '1 day')
      )
    ORDER BY TiedUpCapital DESC
  `, [days]);

  ok(res, { period: `${days} days`, deadStockItems: rows.length, rows });
}));

// GET /api/inventory/report/movement — stock in vs out per day
router.get('/report/movement', authenticate, adminOnly, wrap(async (req, res) => {
  const { from, to, productID } = req.query;
  const dateFrom = from || new Date(Date.now() - 30*24*60*60*1000).toISOString().split('T')[0];
  const dateTo   = to   || new Date().toISOString().split('T')[0];
  const pid = productID ? toInt(productID) : null;

  const inbound = await query(`
    SELECT DATE(AdjustedAt) AS Date, SUM(NewQuantity-OldQuantity)::int AS UnitsIn
    FROM StockAdjustments
    WHERE AdjustedAt BETWEEN ? AND ? AND NewQuantity > OldQuantity ${pid ? 'AND ProductID=?' : ''}
    GROUP BY DATE(AdjustedAt) ORDER BY Date
  `, pid ? [dateFrom, dateTo + ' 23:59:59', pid] : [dateFrom, dateTo + ' 23:59:59']);

  const outbound = await query(`
    SELECT DATE(CreatedAt) AS Date, SUM(Quantity)::int AS UnitsOut
    FROM OrderItems
    WHERE CreatedAt BETWEEN ? AND ? ${pid ? 'AND ProductID=?' : ''}
    GROUP BY DATE(CreatedAt) ORDER BY Date
  `, pid ? [dateFrom, dateTo + ' 23:59:59', pid] : [dateFrom, dateTo + ' 23:59:59']);

  ok(res, { dateFrom, dateTo, inbound, outbound });
}));

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 2 — INDIVIDUAL PRODUCT INVENTORY
// ══════════════════════════════════════════════════════════════════════════════

// POST /api/inventory/bulk-adjust — set stock for many products at once (e.g. after a stock take)
router.post('/bulk-adjust', authenticate, adminOnly,
  [body('adjustments').isArray({ min: 1 })],
  validate,
  wrap(async (req, res) => {
    const { adjustments, reason = 'Bulk stock adjustment' } = req.body;
    const conn = await pool.getConnection();
    const c = conn.getClient();
    const results = { success: [], failed: [] };

    try {
      await c.query('BEGIN');

      for (const adj of adjustments) {
        const { productID, newQuantity, reason: itemReason } = adj;
        const id  = toInt(productID);
        const qty = parseInt(newQuantity, 10);

        if (!id || isNaN(qty) || qty < 0) {
          results.failed.push({ productID, error: 'Invalid quantity' });
          continue;
        }

        const old = (await c.query('SELECT StockQuantity, Name FROM Products WHERE ProductID=$1 AND IsActive=true FOR UPDATE', [id])).rows[0];
        if (!old) { results.failed.push({ productID, error: 'Not found' }); continue; }

        await c.query('UPDATE Products SET StockQuantity=$1, UpdatedAt=NOW() WHERE ProductID=$2', [qty, id]);
        await c.query('INSERT INTO StockAdjustments (ProductID,OldQuantity,NewQuantity,Reason,AdjustedBy) VALUES ($1,$2,$3,$4,$5)',
          [id, old.stockquantity, qty, itemReason || reason, req.user.id]);

        results.success.push({ productID, productName: old.name, oldQty: old.stockquantity, newQty: qty });
      }

      await c.query('COMMIT');
      ok(res, { ...results, total: adjustments.length, successCount: results.success.length, failedCount: results.failed.length });
    } catch (e) {
      try { await c.query('ROLLBACK'); } catch { /* connection gone */ }
      throw e;
    } finally {
      conn.release();
    }
  })
);

// GET /api/inventory/:id — full inventory detail for one product including adjustment history
router.get('/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);

    const product = await one(`
      SELECT p.*, c.CategoryName, s.Name AS SupplierName,
             s.Email AS SupplierEmail, s.City AS SupplierCity,
             (p.StockQuantity * COALESCE(p.CostPrice,0))  AS StockCostValue,
             (p.StockQuantity * p.Price)                  AS StockRetailValue,
             (p.StockQuantity - COALESCE(p.ReservedQty,0)) AS AvailableQty,
             CASE
               WHEN p.StockQuantity = 0                    THEN 'out_of_stock'
               WHEN p.StockQuantity <= p.ReorderLevel      THEN 'low_stock'
               WHEN p.StockQuantity > p.ReorderLevel * 5   THEN 'overstock'
               ELSE 'in_stock'
             END AS StockStatus
      FROM Products p
      LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
      LEFT JOIN Suppliers   s ON s.SupplierID=p.SupplierID
      WHERE p.ProductID=? AND p.IsActive=true
    `, [id]);
    if (!product) return fail(res, 'Product not found', 404);

    const history = await query(`
      SELECT sa.*, au.Email AS AdjustedByEmail
      FROM StockAdjustments sa
      LEFT JOIN AdminUsers au ON au.AdminID=sa.AdjustedBy
      WHERE sa.ProductID=?
      ORDER BY sa.AdjustedAt DESC LIMIT 50
    `, [id]);

    ok(res, { ...product, adjustmentHistory: history });
  })
);

// PATCH /api/inventory/:id/stock — add, remove, set, reserve, unreserve
router.patch('/:id/stock', authenticate, adminOnly,
  [param('id').isInt(),
   body('action').isIn(['add','remove','set','reserve','unreserve']),
   body('quantity').isInt({ min: 0 }),
   body('reason').optional().isString()],
  validate,
  wrap(async (req, res) => {
    const id  = toInt(req.params.id);
    const { action, quantity, reason, reference } = req.body;
    const qty = parseInt(quantity, 10);

    const conn = await pool.getConnection();
    const c = conn.getClient();
    try {
      await c.query('BEGIN');
      // Lock the row: two admins changing stock at once must not overwrite each other.
      const old = (await c.query('SELECT StockQuantity, ReservedQty, Name FROM Products WHERE ProductID=$1 AND IsActive=true FOR UPDATE', [id])).rows[0];
      if (!old) { await c.query('ROLLBACK'); return fail(res, 'Product not found', 404); }

      const oldStock    = Number(old.stockquantity);
      const oldReserved = Number(old.reservedqty) || 0;
      let newStock = oldStock, newReserved = oldReserved;

      switch (action) {
        case 'add':       newStock    = oldStock + qty;    break;
        case 'remove':    newStock    = oldStock - qty;    break;
        case 'set':       newStock    = qty;               break;
        case 'reserve':   newReserved = newReserved + qty; break;
        case 'unreserve': newReserved = Math.max(0, newReserved - qty); break;
      }

      if (newStock < 0) { await c.query('ROLLBACK'); return fail(res, 'Stock cannot go below 0', 400); }
      if (newReserved > newStock) { await c.query('ROLLBACK'); return fail(res, 'Reserved qty cannot exceed stock', 400); }

      await c.query('UPDATE Products SET StockQuantity=$1, ReservedQty=$2, UpdatedAt=NOW() WHERE ProductID=$3', [newStock, newReserved, id]);

      if (['add','remove','set'].includes(action)) {
        await c.query(
          'INSERT INTO StockAdjustments (ProductID, OldQuantity, NewQuantity, Reason, Reference, AdjustedBy) VALUES ($1,$2,$3,$4,$5,$6)',
          [id, oldStock, newStock, reason || action, reference || null, req.user.id]);
      }
      await c.query('COMMIT');

      ok(res, {
        productID: id, productName: old.name,
        oldStock, newStock, oldReserved, newReserved,
        available: newStock - newReserved,
        action, qty,
        message: 'Stock updated successfully',
      });
    } catch (e) {
      try { await c.query('ROLLBACK'); } catch { /* connection gone */ }
      throw e;
    } finally {
      conn.release();
    }
  })
);

// PATCH /api/inventory/:id/reorder-level — update the reorder point
router.patch('/:id/reorder-level', authenticate, adminOnly,
  [param('id').isInt(), body('reorderLevel').isInt({ min: 0 })],
  validate,
  wrap(async (req, res) => {
    const upd = await query('UPDATE Products SET ReorderLevel=?, UpdatedAt=NOW() WHERE ProductID=? RETURNING ProductID', [parseInt(req.body.reorderLevel, 10), toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Product not found', 404);
    ok(res, { message: 'Reorder level updated' });
  })
);

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 4 — PURCHASE ORDERS (GRN — Goods Received Notes)
// ══════════════════════════════════════════════════════════════════════════════

// GET /api/inventory/purchase-orders
router.get('/purchase-orders', authenticate, adminOnly, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const { status, supplier } = req.query;
  const where  = ['1=1'];
  const params = [];

  if (status)   { where.push('po.Status=?');     params.push(status); }
  if (supplier) { where.push('po.SupplierID=?'); params.push(toInt(supplier)); }

  const [[countRow]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM PurchaseOrders po WHERE ${where.join(' AND ')}`, params
  );

  const [rows] = await pool.execute(`
    SELECT po.*, s.Name AS SupplierName,
           au.Email AS CreatedByEmail,
           COUNT(poi.POIID) AS ItemCount,
           SUM(poi.OrderedQty) AS TotalUnitsOrdered,
           SUM(poi.ReceivedQty) AS TotalUnitsReceived
    FROM PurchaseOrders po
    LEFT JOIN Suppliers    s  ON s.SupplierID  = po.SupplierID
    LEFT JOIN AdminUsers   au ON au.AdminID    = po.CreatedBy
    LEFT JOIN PurchaseOrderItems poi ON poi.POID = po.POID
    WHERE ${where.join(' AND ')}
    GROUP BY po.POID
    ORDER BY po.CreatedAt DESC
    LIMIT ${Number(limit)} OFFSET ${Number(offset)}
  `, params);

  ok(res, {
    purchaseOrders: rows,
    pagination: { total: countRow.total, page, limit, pages: Math.ceil(countRow.total / limit) },
  });
}));

// GET /api/inventory/purchase-orders/:id
router.get('/purchase-orders/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const [[po]] = await pool.execute(`
      SELECT po.*, s.Name AS SupplierName, s.ContactEmail AS SupplierEmail,
             au.Email AS CreatedByEmail
      FROM PurchaseOrders po
      LEFT JOIN Suppliers  s  ON s.SupplierID = po.SupplierID
      LEFT JOIN AdminUsers au ON au.AdminID   = po.CreatedBy
      WHERE po.POID=?
    `, [toInt(req.params.id)]);
    if (!po) return fail(res, 'Purchase order not found', 404);

    const [items] = await pool.execute(`
      SELECT poi.*, p.Name AS ProductName, p.SKU, p.Brand, c.CategoryName
      FROM PurchaseOrderItems poi
      JOIN Products    p ON p.ProductID = poi.ProductID
      LEFT JOIN Categories c ON c.CategoryID=p.CategoryID
      WHERE poi.POID=?
    `, [toInt(req.params.id)]);

    ok(res, { ...po, items });
  })
);

// POST /api/inventory/purchase-orders
// Create a new purchase order
router.post('/purchase-orders', authenticate, adminOnly,
  [body('supplierID').isInt(), body('items').isArray({ min: 1 })],
  validate,
  wrap(async (req, res) => {
    const { supplierID, items, notes, expectedDeliveryDate } = req.body;
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // Calculate totals
      let totalAmount = 0;
      const poItems = [];
      for (const item of items) {
        const qty   = parseInt(item.orderedQty);
        const price = parseFloat(item.unitCost);
        totalAmount += qty * price;
        poItems.push({ productID: toInt(item.productID), qty, price, total: qty * price });
      }

      // Generate PO Number
      const poNumber = `PO-${Date.now()}`;

      const [result] = await conn.execute(`
        INSERT INTO PurchaseOrders
          (PONumber, SupplierID, Status, TotalAmount, Notes, ExpectedDeliveryDate, CreatedBy)
        VALUES (?,?,'pending',?,?,?,?)
      `, [poNumber, toInt(supplierID), totalAmount, notes||null, expectedDeliveryDate||null, req.user.id]);

      const poID = result.insertId;

      for (const item of poItems) {
        await conn.execute(`
          INSERT INTO PurchaseOrderItems
            (POID, ProductID, OrderedQty, ReceivedQty, UnitCost, TotalCost)
          VALUES (?,?,?,0,?,?)
        `, [poID, item.productID, item.qty, item.price, item.total]);
      }

      await conn.commit();
      ok(res, { poID, poNumber, totalAmount, itemCount: poItems.length, message: 'Purchase order created' }, 201);
    } catch (e) {
      await conn.rollback(); throw e;
    } finally {
      conn.release();
    }
  })
);

// POST /api/inventory/purchase-orders/:id/receive
// Receive goods against a PO (GRN — Goods Received Note)
router.post('/purchase-orders/:id/receive', authenticate, adminOnly,
  [param('id').isInt(), body('items').isArray({ min: 1 })],
  validate,
  wrap(async (req, res) => {
    const poID = toInt(req.params.id);
    const { items, notes } = req.body;
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      const [[po]] = await conn.execute(
        'SELECT * FROM PurchaseOrders WHERE POID=? AND Status IN ("pending","partial")', [poID]
      );
      if (!po) return fail(res, 'Purchase order not found or already completed', 404);

      const received = [];
      for (const item of items) {
        const qty = parseInt(item.receivedQty);
        if (qty <= 0) continue;

        const productID = toInt(item.productID);

        // Update PO item received qty
        await conn.execute(`
          UPDATE PurchaseOrderItems
          SET ReceivedQty = ReceivedQty + ?
          WHERE POID=? AND ProductID=?
        `, [qty, poID, productID]);

        // Update product stock
        const [[old]] = await conn.execute(
          'SELECT StockQuantity, Name FROM Products WHERE ProductID=?', [productID]
        );
        const newStock = old.StockQuantity + qty;

        await conn.execute(
          'UPDATE Products SET StockQuantity=?, UpdatedAt=NOW() WHERE ProductID=?',
          [newStock, productID]
        );

        // Record adjustment
        await conn.execute(`
          INSERT INTO StockAdjustments
            (ProductID, OldQuantity, NewQuantity, Reason, Reference, AdjustedBy)
          VALUES (?,?,?,?,?,?)
        `, [productID, old.StockQuantity, newStock, `GRN - PO#${po.PONumber}`, po.PONumber, req.user.id]);

        received.push({ productID, productName: old.Name, receivedQty: qty, newStock });
      }

      // Check if PO is fully received
      const [[remaining]] = await conn.execute(`
        SELECT SUM(OrderedQty - ReceivedQty) AS remaining
        FROM PurchaseOrderItems WHERE POID=?
      `, [poID]);

      const newStatus = remaining.remaining <= 0 ? 'received' : 'partial';
      await conn.execute(
        'UPDATE PurchaseOrders SET Status=?, ReceivedAt=NOW(), ReceivedNotes=? WHERE POID=?',
        [newStatus, notes||null, poID]
      );

      await conn.commit();
      ok(res, { poID, status: newStatus, received, message: `GRN processed — PO is now ${newStatus}` });
    } catch (e) {
      await conn.rollback(); throw e;
    } finally {
      conn.release();
    }
  })
);

// PATCH /api/inventory/purchase-orders/:id/cancel
router.patch('/purchase-orders/:id/cancel', authenticate, adminOnly,
  [param('id').isInt()], validate,
  wrap(async (req, res) => {
    const [[po]] = await pool.execute(
      "SELECT POID FROM PurchaseOrders WHERE POID=? AND Status='pending'",
      [toInt(req.params.id)]
    );
    if (!po) return fail(res, 'Order not found or cannot be cancelled', 404);
    await pool.execute("UPDATE PurchaseOrders SET Status='cancelled' WHERE POID=?", [toInt(req.params.id)]);
    ok(res, { message: 'Purchase order cancelled' });
  })
);

// ══════════════════════════════════════════════════════════════════════════════
// SECTION 8 — DATABASE SETUP (Run once to create PO tables)
// ══════════════════════════════════════════════════════════════════════════════

// POST /api/inventory/setup — DISABLED (see note below). Kept, not deleted,
// per the audit rule against removing existing endpoints without flagging.
//
// This endpoint originally ran raw CREATE TABLE/ALTER TABLE statements using
// MySQL-only syntax (AUTO_INCREMENT, inline ENUM, DATETIME, "ON UPDATE
// CURRENT_TIMESTAMP") that is not valid Postgres — so calling it has always
// thrown a syntax error, on every environment since the Postgres migration.
// It also defined PurchaseOrders/PurchaseOrderItems with a DIFFERENT shape
// than the tables that actually exist in postgres_schema.sql today
// (PurchaseOrderItems' key column there is POItemID, not POIID; PONumber,
// ReceivedAt and ReceivedNotes don't exist on the live PurchaseOrders table
// at all) — so even with the syntax fixed, "CREATE TABLE IF NOT EXISTS"
// would silently no-op against the real tables and never actually add
// those columns. That mismatch suggests the purchase-order feature itself
// may have unmet column assumptions elsewhere in this file and needs its
// own, separate audit before anyone resumes relying on it — not something
// to patch blind inside a setup endpoint.
//
// The Suppliers-column half of this endpoint (ContactName, GSTNumber,
// PaymentTerms, LeadTimeDays, Notes, CompanyName) is handled correctly now
// by migrations/phase3_affiliate_supplier_fix.sql, so nothing is lost by
// disabling the endpoint.
router.post('/setup', authenticate, adminOnly, wrap(async (req, res) => {
  fail(res, 'This setup endpoint is disabled: it targeted an outdated, MySQL-only schema definition. Supplier columns are now managed by migrations/phase3_affiliate_supplier_fix.sql; the PurchaseOrders/PurchaseOrderItems column-naming mismatch it also revealed needs its own audit before any fix.', 410);
}));

module.exports = router;
