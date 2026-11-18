// routes/missing.js — saved addresses, invoice, order items, admin reports, bulk import (PostgreSQL).
// Rows are plain objects with lowercase keys; COUNT/SUM of integers are cast to int so the JSON carries numbers.
'use strict';
const router  = require('express').Router();
const { body, param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');

const one = async (sql, params) => (await query(sql, params))[0];
const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const isAdminRole = u => ['admin','super_admin','manager'].includes(u?.role);

// ── Addresses (a customer's own) ───────────────────────────
// Admin and customer ids overlap, so these only ever act on a customer token.
const customerOnly = (req, res, next) =>
  req.user?.role === 'customer' ? next() : fail(res, 'Please sign in with a customer account to manage addresses.', 403);

router.get('/addresses', authenticate, customerOnly, wrap(async (req,res) => {
  ok(res, await query('SELECT * FROM customeraddresses WHERE customerid=? ORDER BY isdefault DESC, createdat DESC', [req.user.id]));
}));

router.post('/addresses', authenticate, customerOnly,
  [body('fullName').notEmpty().trim(), body('phone').notEmpty(), body('line1').notEmpty(),
   body('city').notEmpty(), body('state').notEmpty(), body('pinCode').notEmpty(),
   body('addressType').optional().isIn(['home','work','other'])], validate,
  wrap(async (req,res) => {
    const { fullName,phone,line1,line2,city,state,pinCode,country='India',addressType='home',isDefault=false } = req.body;
    const have = (await one('SELECT COUNT(*)::int AS cnt FROM customeraddresses WHERE customerid=?', [req.user.id])).cnt;
    const setDefault = Boolean(isDefault) || have === 0;
    if (setDefault) await query('UPDATE customeraddresses SET isdefault=false WHERE customerid=?', [req.user.id]);
    const created = await one(
      'INSERT INTO customeraddresses(customerid,fullname,phone,line1,line2,city,state,pincode,country,addresstype,isdefault) VALUES(?,?,?,?,?,?,?,?,?,?,?) RETURNING addressid',
      [req.user.id,fullName,phone,line1,line2||null,city,state,pinCode,country,addressType,setDefault]);
    ok(res, { addressID:created.addressid, message:'Address saved' }, 201);
  })
);

router.put('/addresses/:id', authenticate, customerOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { fullName,phone,line1,line2,city,state,pinCode,addressType,isDefault } = req.body;
    const id = toInt(req.params.id);
    if (!(await one('SELECT 1 FROM customeraddresses WHERE addressid=? AND customerid=?', [id, req.user.id]))) return fail(res, 'Address not found', 404);
    if (isDefault) await query('UPDATE customeraddresses SET isdefault=false WHERE customerid=?', [req.user.id]);
    await query(
      `UPDATE customeraddresses SET fullname=COALESCE(?,fullname), phone=COALESCE(?,phone), line1=COALESCE(?,line1), line2=COALESCE(?,line2),
              city=COALESCE(?,city), state=COALESCE(?,state), pincode=COALESCE(?,pincode), addresstype=COALESCE(?,addresstype), isdefault=COALESCE(?::boolean,isdefault)
        WHERE addressid=? AND customerid=?`,
      [fullName||null,phone||null,line1||null,line2||null,city||null,state||null,pinCode||null,addressType||null,isDefault!=null?Boolean(isDefault):null,id,req.user.id]);
    ok(res, { message:'Address updated' });
  })
);

router.delete('/addresses/:id', authenticate, customerOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    const addr = await one('SELECT isdefault FROM customeraddresses WHERE addressid=? AND customerid=?', [id, req.user.id]);
    if (!addr) return fail(res, 'Address not found', 404);
    await query('DELETE FROM customeraddresses WHERE addressid=? AND customerid=?', [id, req.user.id]);
    // The default was deleted: make the newest remaining address the default.
    if (addr.isdefault) await query('UPDATE customeraddresses SET isdefault=true WHERE addressid=(SELECT addressid FROM customeraddresses WHERE customerid=? ORDER BY createdat DESC LIMIT 1)', [req.user.id]);
    ok(res, { message:'Address deleted' });
  })
);

router.patch('/addresses/:id/default', authenticate, customerOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    if (!(await one('SELECT 1 FROM customeraddresses WHERE addressid=? AND customerid=?', [id, req.user.id]))) return fail(res, 'Address not found', 404);
    await query('UPDATE customeraddresses SET isdefault=(addressid=?) WHERE customerid=?', [id, req.user.id]);   // one statement: never zero or two defaults
    ok(res, { message:'Default address updated' });
  })
);

// ── Invoice ────────────────────────────────────────────────

router.get('/orders/:id/invoice', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    const admin = isAdminRole(req.user);
    const [order, items, pay, ship] = await Promise.all([
      one(`SELECT o.*, CONCAT(c.firstname,' ',c.lastname) AS customername, c.email, c.phonenumber
             FROM orders o INNER JOIN customers c ON c.customerid=o.customerid
            WHERE o.orderid=? ${admin ? '' : 'AND o.customerid=?'}`, admin ? [id] : [id, req.user.id]),
      query(`SELECT oi.productid, oi.quantity, oi.unitprice, oi.mrp, p.name AS productname, p.sku, p.brand,
                    oi.quantity*oi.unitprice AS linetotal,
                    CASE WHEN cat.categoryname IN ('Books') THEN 0 WHEN cat.categoryname IN ('Food & Grocery') THEN 0.05 ELSE 0.18 END AS gstrate
               FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid LEFT JOIN categories cat ON cat.categoryid=p.categoryid
              WHERE oi.orderid=?`, [id]),
      one('SELECT paymentmethod,paymentstatus,transactionreference,paymentdate FROM payments WHERE orderid=?', [id]),
      one('SELECT carrier,trackingnumber,shippingstatus FROM shipping WHERE orderid=?', [id]),
    ]);
    if (!order) return fail(res, 'Order not found', 404);
    const addr = (() => { try { return JSON.parse(order.shippingaddress); } catch { return { raw:order.shippingaddress }; } })();
    ok(res, {
      invoiceNumber: `INV-${order.orderid}-${new Date(order.orderdate).getFullYear()}`,
      invoiceDate: order.orderdate, orderID: order.orderid,
      seller: { name:'Deemona Commerce Pvt. Ltd.', address:'Registered Office, Mumbai, Maharashtra 400001', gstin:'27ABCDE1234F1Z5', email:'billing@deemona.com' },
      buyer: { name:order.customername, email:order.email, phone:order.phonenumber, address:addr },
      items: items.map(i => { const line = num(i.linetotal), rate = Number(i.gstrate);
        return { ...i, linetotal:line, gstrate:rate, cgstAmount:Math.round(line*rate/2*100)/100, sgstAmount:Math.round(line*rate/2*100)/100, totalWithGST:Math.round(line*(1+rate)*100)/100 }; }),
      totals: { subTotal:order.subtotal, taxAmount:order.taxamount, shippingAmount:order.shippingamount, discountAmount:order.discountamount, totalAmount:order.totalamount },
      payment: pay || null, shipping: ship || null,
    });
  })
);

// ── Order items ────────────────────────────────────────────

router.get('/orders/:id/items', authenticate, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const admin = isAdminRole(req.user);
    const id = toInt(req.params.id);
    ok(res, await query(
      `SELECT oi.*, p.name AS productname, p.brand, p.sku, p.imageurls,
              CASE WHEN p.mrp>0 THEN ROUND((p.mrp-oi.unitprice)*100.0/p.mrp,0) ELSE 0 END AS discountpct
         FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid INNER JOIN orders o ON o.orderid=oi.orderid
        WHERE oi.orderid=? ${admin ? '' : 'AND o.customerid=?'}`, admin ? [id] : [id, req.user.id]));
  })
);

router.patch('/admin/order-items/:itemId/fulfillment', authenticate, adminOnly,
  [param('itemId').isInt(), body('fulfillmentStatus').isIn(['pending','processing','picked','packed','shipped','delivered','returned','cancelled'])], validate,
  wrap(async (req,res) => {
    const { fulfillmentStatus, note } = req.body;
    const itemId = toInt(req.params.itemId);
    const current = await one('SELECT orderitemid,fulfillmentstatus,orderid FROM orderitems WHERE orderitemid=?', [itemId]);
    if (!current) return fail(res, 'Order item not found', 404);
    await query('UPDATE orderitems SET fulfillmentstatus=? WHERE orderitemid=?', [fulfillmentStatus, itemId]);
    if (note) await query('INSERT INTO orderstatushistory(orderid,fromstatus,tostatus,changedby,note,changedat) VALUES(?,?,?,?,?,NOW())',
      [current.orderid, current.fulfillmentstatus, fulfillmentStatus, String(req.user.id), `Item ${itemId}: ${note}`]);
    ok(res, { message:`Item fulfillment updated to '${fulfillmentStatus}'` });
  })
);

// ── Reports ────────────────────────────────────────────────

router.get('/admin/reports/sales', authenticate, adminOnly,
  [q('from').optional().isISO8601(), q('to').optional().isISO8601(), q('groupBy').optional().isIn(['day','week','month'])], validate,
  wrap(async (req,res) => {
    const { groupBy='day' } = req.query;
    const s = new Date(req.query.from || Date.now()-30*86400000);
    const e = new Date(req.query.to   || Date.now());
    const dateFmt = { day:"DATE(OrderDate)", week:"TO_CHAR(OrderDate,'IYYY-IW')", month:"TO_CHAR(OrderDate,'YYYY-MM')" }[groupBy];
    const [revenue,topProducts,topCategories,paymentBreakdown,returns] = await Promise.all([
      query(`SELECT ${dateFmt} AS period, COUNT(*)::int AS orders,
                    COALESCE(SUM(CASE WHEN Status NOT IN('cancelled','refunded') THEN TotalAmount ELSE 0 END),0) AS revenue,
                    COALESCE(AVG(CASE WHEN Status NOT IN('cancelled','refunded') THEN TotalAmount END),0) AS aov,
                    COUNT(*) FILTER (WHERE Status='cancelled')::int AS cancelled, COUNT(DISTINCT CustomerID)::int AS uniquecustomers
               FROM orders WHERE OrderDate BETWEEN ? AND ? GROUP BY 1 ORDER BY 1`, [s,e]),
      query(`SELECT p.productid,p.name,p.sku,SUM(oi.quantity)::int AS unitssold,SUM(oi.quantity*oi.unitprice) AS revenue
               FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid INNER JOIN orders o ON o.orderid=oi.orderid
              WHERE o.status NOT IN('cancelled','refunded') AND o.orderdate BETWEEN ? AND ? GROUP BY p.productid ORDER BY revenue DESC LIMIT 10`, [s,e]),
      query(`SELECT c.categoryname,SUM(oi.quantity*oi.unitprice) AS revenue,SUM(oi.quantity)::int AS unitssold
               FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid INNER JOIN categories c ON c.categoryid=p.categoryid INNER JOIN orders o ON o.orderid=oi.orderid
              WHERE o.status NOT IN('cancelled','refunded') AND o.orderdate BETWEEN ? AND ? GROUP BY c.categoryid ORDER BY revenue DESC`, [s,e]),
      query(`SELECT p.paymentmethod,COUNT(*)::int AS transactions,SUM(p.amount) AS totalamount
               FROM payments p INNER JOIN orders o ON o.orderid=p.orderid WHERE p.paymentstatus='completed' AND o.orderdate BETWEEN ? AND ?
              GROUP BY p.paymentmethod ORDER BY totalamount DESC`, [s,e]),
      one(`SELECT COUNT(*)::int AS totalorders, COUNT(*) FILTER (WHERE Status='returned')::int AS returns, COUNT(*) FILTER (WHERE Status='cancelled')::int AS cancellations,
                  ROUND(COUNT(*) FILTER (WHERE Status='returned')*100.0/NULLIF(COUNT(*),0),2) AS returnrate
             FROM orders WHERE OrderDate BETWEEN ? AND ?`, [s,e]),
    ]);
    ok(res, { period:{from:s,to:e,groupBy}, revenueByPeriod:revenue, topProducts, topCategories, paymentBreakdown, returnsAndCancellations:returns });
  })
);

router.get('/admin/reports/inventory', authenticate, adminOnly, wrap(async (req,res) => {
  const [summary,slowMoving,fastMoving,outOfStock] = await Promise.all([
    one(`SELECT COUNT(*)::int AS totalskus, COALESCE(SUM(StockQuantity),0)::int AS totalunits,
                COALESCE(SUM(StockQuantity*COALESCE(CostPrice,Price)),0) AS stockvalue,
                COUNT(*) FILTER (WHERE StockQuantity=0)::int AS outofstock,
                COUNT(*) FILTER (WHERE StockQuantity<=ReorderLevel AND StockQuantity>0)::int AS lowstock
           FROM products WHERE IsActive=true`),
    query(`SELECT p.productid,p.name,p.sku,p.stockquantity,COALESCE(SUM(oi.quantity),0)::int AS unitssold30days
             FROM products p LEFT JOIN orderitems oi ON oi.productid=p.productid
             LEFT JOIN orders o ON o.orderid=oi.orderid AND o.orderdate>=NOW()-INTERVAL '30 days' AND o.status NOT IN('cancelled')
            WHERE p.isactive=true AND p.stockquantity>0 GROUP BY p.productid ORDER BY unitssold30days ASC,p.stockquantity DESC LIMIT 10`),
    query(`SELECT p.productid,p.name,p.sku,p.stockquantity,SUM(oi.quantity)::int AS unitssold30days
             FROM products p INNER JOIN orderitems oi ON oi.productid=p.productid
             INNER JOIN orders o ON o.orderid=oi.orderid AND o.orderdate>=NOW()-INTERVAL '30 days' AND o.status NOT IN('cancelled')
            WHERE p.isactive=true GROUP BY p.productid ORDER BY unitssold30days DESC LIMIT 10`),
    query(`SELECT p.productid,p.name,p.sku,p.reorderlevel,s.name AS suppliername
             FROM products p LEFT JOIN suppliers s ON s.supplierid=p.supplierid WHERE p.stockquantity=0 AND p.isactive=true ORDER BY p.name`),
  ]);
  ok(res, { summary, slowMoving, fastMoving, outOfStock });
}));

router.get('/admin/reports/customers', authenticate, adminOnly, wrap(async (req,res) => {
  const [summary,tiers,topCustomers,churn] = await Promise.all([
    one(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE AccountStatus='active')::int AS active,
                COUNT(*) FILTER (WHERE AccountStatus='suspended')::int AS suspended,
                COUNT(*) FILTER (WHERE RegistrationDate>=NOW()-INTERVAL '30 days')::int AS newlast30days,
                ROUND(COALESCE(AVG(LoyaltyPoints),0),1) AS avgloyaltypoints FROM customers`),
    query("SELECT loyaltytier,COUNT(*)::int AS customercount,ROUND(AVG(loyaltypoints),1) AS avgpoints FROM customers WHERE accountstatus='active' GROUP BY loyaltytier ORDER BY customercount DESC"),
    query(`SELECT c.customerid,CONCAT(c.firstname,' ',c.lastname) AS name,c.email,c.loyaltytier,c.loyaltypoints,COUNT(DISTINCT o.orderid)::int AS orders,COALESCE(SUM(o.totalamount),0) AS lifetimevalue
             FROM customers c LEFT JOIN orders o ON o.customerid=c.customerid AND o.status NOT IN('cancelled','refunded')
            GROUP BY c.customerid ORDER BY lifetimevalue DESC LIMIT 10`),
    one(`SELECT COUNT(*)::int AS churnedcustomers FROM customers c WHERE c.accountstatus='active'
            AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.customerid=c.customerid AND o.orderdate>=NOW()-INTERVAL '90 days')
            AND EXISTS (SELECT 1 FROM orders o2 WHERE o2.customerid=c.customerid)`),
  ]);
  ok(res, { summary, tierBreakdown:tiers, topCustomers, churn });
}));

// ── Bulk product import ────────────────────────────────────

router.post('/admin/products/bulk', authenticate, adminOnly,
  [body('products').isArray({min:1,max:100})], validate,
  wrap(async (req,res) => {
    const { products } = req.body;
    const results = { created:[], skipped:[], errors:[] };
    for (const p of products) {
      try {
        if (!p.name||!p.sku||!p.price) { results.skipped.push({ sku:p.sku||'unknown', reason:'Missing name, sku, or price' }); continue; }
        if (await one('SELECT 1 FROM products WHERE sku=?', [p.sku])) { results.skipped.push({ sku:p.sku, reason:'SKU already exists' }); continue; }
        const created = await one(
          'INSERT INTO products(name,description,sku,brand,categoryid,price,mrp,stockquantity,reorderlevel,tags,isfeatured) VALUES(?,?,?,?,?,?,?,?,?,?,?) RETURNING productid',
          [p.name,p.description||null,p.sku,p.brand||null,p.categoryID||null,parseFloat(p.price),parseFloat(p.mrp||p.price),parseInt(p.stockQuantity||0),parseInt(p.reorderLevel||10),p.tags||null,Boolean(p.isFeatured)]);
        results.created.push({ sku:p.sku, productID:created.productid });
      } catch(e) { results.errors.push({ sku:p.sku||'unknown', error:e.message }); }
    }
    ok(res, { summary:{ total:products.length, created:results.created.length, skipped:results.skipped.length, errors:results.errors.length }, ...results }, 207);
  })
);

// ── Admin customers alias ──────────────────────────────────

router.get('/admin/customers', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { search, status, tier } = req.query;
  const where=['1=1']; const params=[];
  if (search) { where.push('(c.firstname ILIKE ? OR c.lastname ILIKE ? OR c.email ILIKE ?)'); const t=`%${search}%`; params.push(t,t,t); }
  if (status) { where.push('c.accountstatus=?'); params.push(status); }
  if (tier)   { where.push('c.loyaltytier=?');   params.push(tier); }
  const total = (await one(`SELECT COUNT(*)::int AS total FROM customers c WHERE ${where.join(' AND ')}`, params)).total;
  const rows = await query(
    `SELECT c.customerid,CONCAT(c.firstname,' ',c.lastname) AS name,c.email,c.phonenumber,c.city,c.loyaltypoints,c.loyaltytier,c.accountstatus,c.registrationdate,c.lastlogin,
            COUNT(DISTINCT o.orderid)::int AS ordercount,COALESCE(SUM(o.totalamount),0) AS lifetimevalue
       FROM customers c LEFT JOIN orders o ON o.customerid=c.customerid AND o.status NOT IN('cancelled','refunded')
      WHERE ${where.join(' AND ')} GROUP BY c.customerid ORDER BY lifetimevalue DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
  ok(res, { customers:rows, pagination:{total,page,limit,pages:Math.ceil(total/limit)} });
}));

module.exports = router;
