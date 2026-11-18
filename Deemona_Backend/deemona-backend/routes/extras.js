// routes/extras.js — Reviews, Wishlist, Discounts, Affiliates, Suppliers, Search and admin dashboard/analytics (PostgreSQL).
// Rows are plain objects with lowercase keys; COUNTs are cast to int so the JSON carries numbers.
// (The public GET /products/:id/reviews lives in catalogue.js.)
'use strict';
const router = require('express').Router();
const { body, param } = require('express-validator');
const pool   = require('../config/db');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');

const one = async (sql, params) => (await query(sql, params))[0];
const pages = (total, limit) => Math.ceil(total / limit);
// Admin and customer ids overlap, so anything that acts "as the customer" must be given a customer token.
const customerOnly = (req, res, next) =>
  req.user?.role === 'customer' ? next() : fail(res, 'Please sign in with a customer account.', 403);

// ══ REVIEWS ════════════════════════════════════════════════

async function recomputeRating(productId) {
  await query(
    `UPDATE products SET averagerating = COALESCE((SELECT ROUND(AVG(rating),2) FROM reviews WHERE productid=? AND moderationstatus='approved'),0),
                         reviewscount  = (SELECT COUNT(*)::int FROM reviews WHERE productid=? AND moderationstatus='approved')
      WHERE productid=?`, [productId, productId, productId]);
}

// The storefront form sends Rating/Comment/Title; the API reads rating/comment/title. Accept both.
const lowerReviewFields = (req, res, next) => {
  for (const k of ['Rating', 'Comment', 'Title']) if (req.body?.[k] !== undefined && req.body[k.toLowerCase()] === undefined) req.body[k.toLowerCase()] = req.body[k];
  next();
};

router.post('/products/:id/reviews', authenticate, customerOnly, lowerReviewFields,
  [param('id').isInt(), body('rating').isInt({min:1,max:5}), body('comment').optional().isLength({max:2000}), body('title').optional().isLength({max:200})], validate,
  wrap(async (req,res) => {
    const rating = parseInt(req.body.rating, 10);
    const { title, comment } = req.body;
    const productId = toInt(req.params.id);
    const spamWords = ['http','www.','free money','click here','buy now'];
    const text = ((comment||'')+(title||'')).toLowerCase();
    if (spamWords.some(k=>text.includes(k))) return fail(res, 'Review contains disallowed content', 400);
    if (!(await one('SELECT 1 FROM products WHERE productid=?', [productId]))) return fail(res, 'Product not found', 404);
    if (await one('SELECT 1 FROM reviews WHERE productid=? AND customerid=?', [productId, req.user.id])) return fail(res, 'You already reviewed this product', 409);
    const isVerified = Boolean(await one("SELECT 1 FROM orderitems oi INNER JOIN orders o ON o.orderid=oi.orderid WHERE o.customerid=? AND oi.productid=? AND o.status='delivered' LIMIT 1", [req.user.id, productId]));
    const moderationStatus = isVerified && rating>=4 ? 'approved' : (!isVerified && rating===1 ? 'flagged' : 'pending');
    const created = await one(
      'INSERT INTO reviews(productid,customerid,rating,title,comment,verifiedpurchase,moderationstatus) VALUES(?,?,?,?,?,?,?) RETURNING reviewid',
      [productId, req.user.id, rating, title||null, comment||null, isVerified, moderationStatus]);
    if (moderationStatus === 'approved') {
      await recomputeRating(productId);
      await query('UPDATE customers SET loyaltypoints=COALESCE(loyaltypoints,0)+50 WHERE customerid=?', [req.user.id]);   // review reward
    }
    ok(res, { reviewID:created.reviewid, moderationStatus, pointsAwarded:moderationStatus==='approved'?50:0, message:'Review submitted' }, 201);
  })
);

router.patch('/reviews/:id/helpful', authenticate, customerOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const id = toInt(req.params.id);
    if (!(await one('SELECT 1 FROM reviews WHERE reviewid=?', [id]))) return fail(res, 'Review not found', 404);
    const vote = await query('INSERT INTO reviewhelpfulvotes(reviewid,customerid) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING reviewid', [id, req.user.id]);
    if (!vote.length) return fail(res, 'Already voted', 409);
    await query('UPDATE reviews SET helpfulvotes=COALESCE(helpfulvotes,0)+1 WHERE reviewid=?', [id]);
    ok(res, { message:'Marked as helpful' });
  })
);

router.patch('/admin/reviews/:id', authenticate, adminOnly,
  [param('id').isInt(), body('moderationStatus').optional().isIn(['approved','pending','flagged','rejected'])], validate,
  wrap(async (req,res) => {
    const { moderationStatus, reply } = req.body;
    const id = toInt(req.params.id);
    const upd = await query(
      `UPDATE reviews SET moderationstatus=COALESCE(?,moderationstatus), reply=COALESCE(?,reply),
              replydate=CASE WHEN ?::text IS NOT NULL THEN NOW() ELSE replydate END
        WHERE reviewid=? RETURNING productid`, [moderationStatus||null, reply||null, reply||null, id]);
    if (!upd.length) return fail(res, 'Review not found', 404);
    if (moderationStatus) await recomputeRating(upd[0].productid);   // approving AND un-approving change the average
    ok(res, { message:'Review updated' });
  })
);

router.delete('/admin/reviews/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const del = await query('DELETE FROM reviews WHERE reviewid=? RETURNING productid', [toInt(req.params.id)]);
    if (del.length) await recomputeRating(del[0].productid);
    ok(res, { message:'Review deleted' });
  })
);

router.get('/admin/reviews', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const where=['1=1']; const params=[];
  if (req.query.status) { where.push('r.moderationstatus=?'); params.push(req.query.status); }
  const total = (await one(`SELECT COUNT(*)::int AS total FROM reviews r WHERE ${where.join(' AND ')}`, params)).total;
  const rows = await query(
    `SELECT r.*, p.name AS productname, CONCAT(c.firstname,' ',c.lastname) AS customername
       FROM reviews r INNER JOIN products p ON p.productid=r.productid INNER JOIN customers c ON c.customerid=r.customerid
      WHERE ${where.join(' AND ')} ORDER BY r.reviewdate DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  ok(res, { reviews:rows, pagination:{total,page,limit,pages:pages(total,limit)} });
}));

// ══ WISHLIST ════════════════════════════════════════════════
// Tables: wishlists (one per customer) and wishlistitems.

const wishlistIdOf = async customerId => {
  await query('INSERT INTO wishlists(customerid) VALUES(?) ON CONFLICT (customerid) DO NOTHING', [customerId]);
  return (await one('SELECT wishlistid FROM wishlists WHERE customerid=?', [customerId])).wishlistid;
};

router.get('/wishlist', authenticate, customerOnly, wrap(async (req,res) => {
  ok(res, await query(
    `SELECT w.wishlistid, p.productid, p.name, p.price, p.mrp, p.brand, p.averagerating, p.stockquantity, p.imageurls, c.categoryname
       FROM wishlists w INNER JOIN wishlistitems wi ON wi.wishlistid=w.wishlistid
       INNER JOIN products p ON p.productid=wi.productid LEFT JOIN categories c ON c.categoryid=p.categoryid
      WHERE w.customerid=? AND p.isactive=true ORDER BY wi.addedat DESC`, [req.user.id]));
}));

router.post('/wishlist/:productId', authenticate, customerOnly, [param('productId').isInt()], validate,
  wrap(async (req,res) => {
    const productId = toInt(req.params.productId);
    if (!(await one('SELECT 1 FROM products WHERE productid=? AND isactive=true', [productId]))) return fail(res, 'Product not found', 404);
    const wid = await wishlistIdOf(req.user.id);
    const added = await query('INSERT INTO wishlistitems(wishlistid,productid) VALUES(?,?) ON CONFLICT (wishlistid,productid) DO NOTHING RETURNING productid', [wid, productId]);
    if (!added.length) return fail(res, 'Already in wishlist', 409);
    ok(res, { message:'Added to wishlist' }, 201);
  })
);

router.delete('/wishlist/:productId', authenticate, customerOnly, [param('productId').isInt()], validate,
  wrap(async (req,res) => {
    await query('DELETE FROM wishlistitems WHERE productid=? AND wishlistid IN (SELECT wishlistid FROM wishlists WHERE customerid=?)', [toInt(req.params.productId), req.user.id]);
    ok(res, { message:'Removed from wishlist' });
  })
);

router.delete('/wishlist', authenticate, customerOnly, wrap(async (req,res) => {
  await query('DELETE FROM wishlistitems WHERE wishlistid IN (SELECT wishlistid FROM wishlists WHERE customerid=?)', [req.user.id]);
  ok(res, { message:'Wishlist cleared' });
}));

router.post('/wishlist/:productId/move-to-cart', authenticate, customerOnly, [param('productId').isInt()], validate,
  wrap(async (req,res) => {
    const productId = toInt(req.params.productId);
    const p = await one('SELECT price, stockquantity FROM products WHERE productid=? AND isactive=true', [productId]);
    if (!p) return fail(res, 'Product not found', 404);
    if (Number(p.stockquantity) < 1) return fail(res, 'Product out of stock', 400);
    const conn = await pool.getConnection(); const c = conn.getClient();
    try {
      await c.query('BEGIN');
      await c.query('INSERT INTO carts(customerid) VALUES($1) ON CONFLICT (customerid) DO NOTHING', [req.user.id]);
      const cartId = (await c.query('SELECT cartid FROM carts WHERE customerid=$1', [req.user.id])).rows[0].cartid;
      await c.query('INSERT INTO cartitems(cartid,productid,quantity,price) VALUES($1,$2,1,$3) ON CONFLICT (cartid,productid) DO UPDATE SET quantity=cartitems.quantity+1', [cartId, productId, p.price]);
      await c.query('DELETE FROM wishlistitems WHERE productid=$1 AND wishlistid IN (SELECT wishlistid FROM wishlists WHERE customerid=$2)', [productId, req.user.id]);
      await c.query('COMMIT');
    } catch (e) { try { await c.query('ROLLBACK'); } catch { /* connection gone */ } throw e; }
    finally { conn.release(); }
    ok(res, { message:'Moved to cart' });
  })
);

// ══ DISCOUNTS ══════════════════════════════════════════════
// activestatus is compared as an integer so it works whether the column is 0/1 or true/false.

router.get('/discounts/active', wrap(async (req,res) => {
  ok(res, await query(
    `SELECT discountid,code,description,discounttype,discountpercentage,discountamount,minordervalue,maxdiscountamount,startdate,enddate
       FROM discounts WHERE activestatus::int=1 AND NOW() BETWEEN startdate AND enddate AND showpublicly=true
      ORDER BY discountpercentage DESC NULLS LAST`));
}));

router.post('/discounts/validate', authenticate,
  [body('code').notEmpty().trim(), body('orderAmount').isFloat({min:0})], validate,
  wrap(async (req,res) => {
    const { code } = req.body; const orderAmount = Number(req.body.orderAmount);
    const d = await one('SELECT * FROM discounts WHERE code=? AND activestatus::int=1 AND NOW() BETWEEN startdate AND enddate AND (usagelimit IS NULL OR usagecount<usagelimit)', [code.toUpperCase()]);
    if (!d) return fail(res, 'Invalid or expired coupon code', 400);
    if (orderAmount < Number(d.minordervalue || 0)) return fail(res, `Minimum order ₹${d.minordervalue} required`, 400);
    const maxOff = d.maxdiscountamount ? Number(d.maxdiscountamount) : Infinity;
    const savings = d.discounttype==='percentage'
      ? Math.min(Math.round(orderAmount*Number(d.discountpercentage||0)/100), maxOff)
      : Number(d.discountamount||0);
    const capped = Math.min(savings, orderAmount*0.5);
    ok(res, { discountID:d.discountid, code:d.code, description:d.description, savings:capped, discountAmount:capped });
  })
);

router.get('/admin/discounts', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const total = (await one('SELECT COUNT(*)::int AS total FROM discounts')).total;
  const rows = await query('SELECT * FROM discounts ORDER BY createdat DESC LIMIT ? OFFSET ?', [limit,offset]);
  ok(res, { discounts:rows, pagination:{total,page,limit,pages:pages(total,limit)} });
}));

router.get('/discounts/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const d = await one('SELECT * FROM discounts WHERE discountid=?', [toInt(req.params.id)]);
    if (!d) return fail(res, 'Discount not found', 404);
    ok(res, d);
  })
);

router.post('/admin/discounts', authenticate, adminOnly,
  [body('code').notEmpty().trim().toUpperCase(), body('discountType').isIn(['percentage','fixed']),
   body('startDate').isISO8601(), body('endDate').isISO8601()], validate,
  wrap(async (req,res) => {
    const { code,description,discountType,discountPercentage,discountAmount,minOrderValue,maxDiscountAmount,usageLimit,startDate,endDate,activeStatus,showPublicly } = req.body;
    if (await one('SELECT 1 FROM discounts WHERE code=?', [code.toUpperCase()])) return fail(res, 'Coupon code already exists', 409);
    const created = await one(
      'INSERT INTO discounts(code,description,discounttype,discountpercentage,discountamount,minordervalue,maxdiscountamount,usagelimit,startdate,enddate,activestatus,showpublicly) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) RETURNING discountid',
      [code.toUpperCase(),description||null,discountType,discountPercentage||null,discountAmount||null,minOrderValue||0,maxDiscountAmount||null,usageLimit||null,startDate,endDate,activeStatus!==false?1:0,Boolean(showPublicly)]);
    ok(res, { discountID:created.discountid, message:'Discount created' }, 201);
  })
);

router.put('/admin/discounts/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const { description,discountPercentage,discountAmount,minOrderValue,maxDiscountAmount,usageLimit,startDate,endDate,activeStatus,showPublicly } = req.body;
    const upd = await query(
      `UPDATE discounts SET description=COALESCE(?,description),discountpercentage=COALESCE(?,discountpercentage),discountamount=COALESCE(?,discountamount),
              minordervalue=COALESCE(?,minordervalue),maxdiscountamount=COALESCE(?,maxdiscountamount),usagelimit=COALESCE(?,usagelimit),
              startdate=COALESCE(?::timestamp,startdate),enddate=COALESCE(?::timestamp,enddate),activestatus=COALESCE(?::smallint,activestatus),showpublicly=COALESCE(?::boolean,showpublicly)
        WHERE discountid=? RETURNING discountid`,
      [description||null,discountPercentage||null,discountAmount||null,minOrderValue||null,maxDiscountAmount||null,usageLimit||null,startDate||null,endDate||null,
       activeStatus!=null?(activeStatus===true||activeStatus===1||activeStatus==='1'?1:0):null,showPublicly!=null?Boolean(showPublicly):null,toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Discount not found', 404);
    ok(res, { message:'Discount updated' });
  })
);

router.delete('/admin/discounts/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await query('DELETE FROM discounts WHERE discountid=?', [toInt(req.params.id)]);
    ok(res, { message:'Discount deleted' });
  })
);

// ══ AFFILIATES ═════════════════════════════════════════════

router.get('/affiliates', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const total = (await one('SELECT COUNT(*)::int AS total FROM affiliates')).total;
  const rows = await query(
    `SELECT a.*, COUNT(ac.conversionid)::int AS conversions, COALESCE(SUM(ac.commissionearned),0) AS totalearned
       FROM affiliates a LEFT JOIN affiliateconversions ac ON ac.affiliateid=a.affiliateid
      GROUP BY a.affiliateid ORDER BY a.createdat DESC LIMIT ? OFFSET ?`, [limit,offset]);
  ok(res, { affiliates:rows, pagination:{total,page,limit,pages:pages(total,limit)} });
}));

router.get('/affiliates/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    const a = await one('SELECT * FROM affiliates WHERE affiliateid=?', [toInt(req.params.id)]);
    if (!a) return fail(res, 'Affiliate not found', 404);
    ok(res, a);
  })
);

// Needs a login: a customer can only credit THEIR OWN order (admins may credit any). An order can earn commission for one affiliate only,
// and cancelled orders earn nothing. Previously anyone could post any order id and mint commission.
router.post('/affiliates/track', authenticate, wrap(async (req,res) => {
  const { referralCode, orderID } = req.body;
  if (!referralCode) return fail(res, 'Referral code required', 400);
  const oid = parseInt(orderID, 10);
  if (!Number.isInteger(oid)) return fail(res, 'Order not found', 404);
  const aff = await one("SELECT affiliateid,commissionrate FROM affiliates WHERE referralcode=? AND status='active'", [referralCode]);
  if (!aff) return fail(res, 'Invalid referral code', 404);
  const order = await one('SELECT totalamount, customerid, status FROM orders WHERE orderid=?', [oid]);
  if (!order) return fail(res, 'Order not found', 404);
  const isAdmin = req.user.role !== 'customer';
  if (!isAdmin && Number(order.customerid) !== Number(req.user.id)) return fail(res, 'Order not found', 404);   // not yours: look the same as missing
  if (['cancelled', 'refunded'].includes(String(order.status))) return fail(res, 'This order cannot earn commission', 400);
  const other = await one('SELECT affiliateid FROM affiliateconversions WHERE orderid=? AND affiliateid<>?', [oid, aff.affiliateid]);
  if (other) return fail(res, 'This order is already credited to another affiliate', 409);
  const commission = Math.round(Number(order.totalamount)*(Number(aff.commissionrate)/100)*100)/100;
  // One conversion per (affiliate, order): tracking the same order again updates it. Earnings change only by the difference.
  const prev = await one('SELECT commissionearned FROM affiliateconversions WHERE affiliateid=? AND orderid=?', [aff.affiliateid, oid]);
  await query('INSERT INTO affiliateconversions(affiliateid,orderid,commissionearned) VALUES(?,?,?) ON CONFLICT (affiliateid,orderid) DO UPDATE SET commissionearned=EXCLUDED.commissionearned', [aff.affiliateid, oid, commission]);
  await query('UPDATE affiliates SET totalearnings=totalearnings+?,totalclicks=totalclicks+1 WHERE affiliateid=?', [commission - Number(prev?.commissionearned || 0), aff.affiliateid]);
  ok(res, { message:'Conversion tracked', commission });
}));

router.delete('/affiliates/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await query('DELETE FROM affiliates WHERE affiliateid=?', [toInt(req.params.id)]);
    ok(res, { message:'Affiliate deleted' });
  })
);

// ══ SUPPLIERS ══════════════════════════════════════════════

router.get('/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const total = (await one('SELECT COUNT(*)::int AS total FROM suppliers')).total;
  const rows = await query('SELECT * FROM suppliers ORDER BY COALESCE(companyname,name) ASC LIMIT ? OFFSET ?', [limit,offset]);
  ok(res, { suppliers:rows, pagination:{total,page,limit,pages:pages(total,limit)} });
}));

router.delete('/suppliers/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    try { await query('DELETE FROM suppliers WHERE supplierid=?', [toInt(req.params.id)]); }
    catch (e) { if (e.code === '23503') return fail(res, 'This supplier still has products or purchase orders. Reassign them first.', 409); throw e; }
    ok(res, { message:'Supplier deleted' });
  })
);

// ══ SEARCH ═════════════════════════════════════════════════

router.get('/search/autocomplete', wrap(async (req,res) => {
  const text = String(req.query.q || '');
  if (text.length < 2) return ok(res, []);
  const like = `%${text}%`;
  ok(res, await query(
    'SELECT productid,name,price,brand,imageurls FROM products WHERE isactive=true AND (name ILIKE ? OR brand ILIKE ? OR tags ILIKE ?) AND (showpublicly=true OR showpublicly IS NULL) ORDER BY viewscount DESC LIMIT 8',
    [like, like, like]));
}));

router.get('/search', wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const text = req.query.q;
  const { category, minPrice, maxPrice, sort='relevance' } = req.query;
  if (!text?.trim()) return fail(res, 'Search query required', 400);
  const term = `%${text.trim()}%`;
  const where = ['p.isactive=true','(p.showpublicly=true OR p.showpublicly IS NULL)','(p.name ILIKE ? OR p.description ILIKE ? OR p.brand ILIKE ? OR p.tags ILIKE ? OR c.categoryname ILIKE ?)'];
  const params = [term,term,term,term,term];
  if (category) { where.push('c.categoryname=?'); params.push(category); }
  if (minPrice) { where.push('p.price>=?'); params.push(parseFloat(minPrice)); }
  if (maxPrice) { where.push('p.price<=?'); params.push(parseFloat(maxPrice)); }
  const sortMap = { price_asc:'p.price ASC', price_desc:'p.price DESC', rating:'p.averagerating DESC', newest:'p.createdat DESC', relevance:'p.isfeatured DESC,p.viewscount DESC' };
  const total = (await one(`SELECT COUNT(*)::int AS total FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' AND ')}`, params)).total;
  const rows = await query(
    `SELECT p.productid,p.name,p.price,p.mrp,p.brand,p.averagerating,p.reviewscount,p.stockquantity,p.isfeatured,p.imageurls,c.categoryname,
            CASE WHEN p.mrp>0 THEN ROUND((p.mrp-p.price)*100.0/p.mrp,0) ELSE 0 END AS discountpct
       FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid
      WHERE ${where.join(' AND ')} ORDER BY ${sortMap[sort]||'p.isfeatured DESC'} LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
  ok(res, { query:text, products:rows, pagination:{total,page,limit,pages:pages(total,limit)} });
}));

// ══ ADMIN DASHBOARD + ANALYTICS ═══════════════════════════

router.get('/admin/dashboard', authenticate, adminOnly, wrap(async (req,res) => {
  const [summary,statusRows,topProducts,revenueByCategory] = await Promise.all([
    one(`SELECT
      (SELECT COUNT(*)::int FROM customers WHERE accountstatus='active') AS totalcustomers,
      (SELECT COUNT(*)::int FROM orders) AS totalorders,
      (SELECT COALESCE(SUM(totalamount),0) FROM orders WHERE status NOT IN ('cancelled','refunded')) AS totalrevenue,
      (SELECT COUNT(*)::int FROM orders WHERE status='pending') AS pendingorders,
      (SELECT COALESCE(AVG(totalamount),0) FROM orders WHERE status NOT IN ('cancelled','refunded')) AS avgordervalue,
      (SELECT COUNT(*)::int FROM products WHERE stockquantity<=reorderlevel AND isactive=true) AS lowstockitems,
      (SELECT COALESCE(AVG(averagerating),0) FROM products WHERE isactive=true AND reviewscount>0) AS avgrating`),
    query('SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status'),
    query(`SELECT p.productid, p.name, p.price, c.categoryname, SUM(oi.quantity)::int AS totalsold, SUM(oi.quantity*oi.unitprice) AS revenue
             FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid LEFT JOIN categories c ON c.categoryid=p.categoryid INNER JOIN orders o ON o.orderid=oi.orderid
            WHERE o.status NOT IN ('cancelled','refunded') GROUP BY p.productid, p.name, p.price, c.categoryname ORDER BY revenue DESC LIMIT 10`),
    query(`SELECT c.categoryname, SUM(oi.quantity*oi.unitprice) AS revenue
             FROM orderitems oi INNER JOIN products p ON p.productid=oi.productid INNER JOIN categories c ON c.categoryid=p.categoryid INNER JOIN orders o ON o.orderid=oi.orderid
            WHERE o.status NOT IN ('cancelled','refunded') GROUP BY c.categoryid, c.categoryname ORDER BY revenue DESC`),
  ]);
  const ordersByStatus = {};
  statusRows.forEach(r => { ordersByStatus[r.status] = r.count; });
  ok(res, { summary: summary || {}, ordersByStatus, topProducts, revenueByCategory });
}));

router.get('/admin/analytics/revenue', authenticate, adminOnly, wrap(async (req,res) => {
  const days = Math.min(365, Math.max(1, parseInt(req.query.days||30, 10) || 30));
  const [daily,byMethod,refund] = await Promise.all([
    query(`SELECT DATE(orderdate) AS date, COUNT(*)::int AS orders, COALESCE(SUM(totalamount),0) AS revenue FROM orders
            WHERE status NOT IN ('cancelled','refunded') AND orderdate>=NOW()-(?::int*INTERVAL '1 day') GROUP BY DATE(orderdate) ORDER BY date ASC`, [days]),
    query(`SELECT paymentmethod, COUNT(*)::int AS orders, COALESCE(SUM(totalamount),0) AS revenue FROM orders
            WHERE status NOT IN ('cancelled','refunded') AND orderdate>=NOW()-(?::int*INTERVAL '1 day') GROUP BY paymentmethod ORDER BY revenue DESC`, [days]),
    one(`SELECT ROUND(COUNT(*) FILTER (WHERE status IN ('returned','refunded'))*100.0/NULLIF(COUNT(*),0),2) AS refundrate FROM orders WHERE orderdate>=NOW()-(?::int*INTERVAL '1 day')`, [days]),
  ]);
  ok(res, { daily, byMethod, refundRate: Number(refund?.refundrate) || 0, period:days });
}));

router.get('/admin/analytics/customers', authenticate, adminOnly, wrap(async (req,res) => {
  const [acquisition,retention,tiers] = await Promise.all([
    query("SELECT TO_CHAR(registrationdate,'YYYY-MM') AS month, COUNT(*)::int AS newcustomers FROM customers GROUP BY 1 ORDER BY month DESC LIMIT 12"),
    one(`SELECT
      (SELECT COUNT(DISTINCT customerid)::int FROM orders WHERE orderdate>=NOW()-INTERVAL '30 days') AS activelast30days,
      (SELECT COUNT(*)::int FROM customers WHERE accountstatus='active') AS totalactive,
      (SELECT ROUND(AVG(order_count),2) FROM (SELECT customerid,COUNT(*) AS order_count FROM orders GROUP BY customerid) t) AS avgorderspercustomer`),
    query("SELECT loyaltytier, COUNT(*)::int AS count FROM customers WHERE accountstatus='active' GROUP BY loyaltytier"),
  ]);
  ok(res, { acquisition, retention, tierDistribution:tiers });
}));

module.exports = router;
