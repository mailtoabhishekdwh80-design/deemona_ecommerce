// routes/finance.js — GMV, commission, shipping and contribution-margin reporting (admin / super_admin only).
//
// Every figure is computed from orders already in the database; nothing here changes order data.
// Definitions (also returned in `notes` so the screen can show them):
//   GMV            merchandise value at selling price (unit price x qty). Excludes GST and shipping.
//   Net GMV        GMV minus cancelled orders/items and returned/refunded orders/items.
//   Commission     marketplace (seller) items only. Actual ledger amount once the order has been accrued
//                  (delivered + payout hold passed); before that, an estimate from the current commission rules.
//   Own-stock GP   items with no seller (Deemona's own stock): selling price minus products.costprice.
//   Shipping       charged = orders.shippingamount; cost = shipping.carriercost (entered by an admin).
//   Contribution   commission + own-stock gross profit + shipping charged - shipping cost - discounts.
//   Not included   GST (collected for the government), payment-gateway fees, packaging, marketing.
// Days are bucketed in REPORT_TZ (default Asia/Kolkata) so "today" matches the business day.
'use strict';
const router = require('express').Router();
const { body, param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate } = require('../middleware');
const audit = require('../services/audit');

const TZ = process.env.REPORT_TZ || 'Asia/Kolkata';
const MAX_DAYS = 366;

const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 10000) / 100 : 0);

// ── period handling ───────────────────────────────────────────
const todayLocal = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });   // YYYY-MM-DD
const addDays = (ymd, n) => { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function period(req) {
  const to = (req.query.to || todayLocal()).slice(0, 10);
  const from = (req.query.from || addDays(to, -29)).slice(0, 10);
  if (from > to) return { error: '"from" must not be after "to"' };
  const days = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
  if (days > MAX_DAYS) return { error: `Period too long (max ${MAX_DAYS} days)` };
  return { from, to, days };
}
const periodRules = [q('from').optional().isISO8601(), q('to').optional().isISO8601()];

// ── SQL building blocks ───────────────────────────────────────
// $1 = from (date), $2 = to (date), $3 = time zone
const LOCAL_DAY = `((o.orderdate AT TIME ZONE 'UTC') AT TIME ZONE $3)::date`;

const ITEMS_CTE = `
  items AS (
    SELECT o.orderid, ${LOCAL_DAY}::text AS day, oi.quantity, p.sellerid, p.categoryid, p.costprice,
           (oi.unitprice * oi.quantity) AS gross,
           (o.status = 'cancelled' OR COALESCE(oi.fulfillmentstatus,'') = 'cancelled') AS is_cancelled,
           (o.status IN ('returned','refunded') OR COALESCE(oi.fulfillmentstatus,'') = 'returned') AS is_returned,
           l.entryid, l.status AS lstatus, l.commissionamount AS lcomm,
           COALESCE(l.commissionrate, (
             SELECT r.ratepercent FROM commission_rules r
              WHERE r.active AND (r.sellerid = p.sellerid OR r.sellerid IS NULL) AND (r.categoryid = p.categoryid OR r.categoryid IS NULL)
              ORDER BY (r.sellerid IS NOT NULL) DESC, (r.categoryid IS NOT NULL) DESC LIMIT 1)) AS rate
      FROM orders o
      JOIN orderitems oi ON oi.orderid = o.orderid
      JOIN products p ON p.productid = oi.productid
      LEFT JOIN seller_ledger l ON l.orderitemid = oi.orderitemid AND l.status <> 'reversed'
     WHERE ${LOCAL_DAY} BETWEEN $1::date AND $2::date
  ),
  priced AS (
    SELECT items.*,
           CASE WHEN sellerid IS NULL THEN 0
                WHEN entryid IS NOT NULL THEN COALESCE(lcomm, 0)
                ELSE COALESCE(ROUND(gross * rate / 100, 2), 0) END AS comm
      FROM items
  )`;

const NET = 'NOT is_cancelled AND NOT is_returned';

const ITEM_MEASURES = `
    COALESCE(SUM(gross) FILTER (WHERE NOT is_cancelled), 0)                          AS placed_gmv,
    COALESCE(SUM(gross) FILTER (WHERE is_cancelled), 0)                              AS cancelled_gmv,
    COALESCE(SUM(gross) FILTER (WHERE NOT is_cancelled AND is_returned), 0)          AS returned_gmv,
    COALESCE(SUM(gross) FILTER (WHERE ${NET}), 0)                                    AS net_gmv,
    COALESCE(SUM(gross) FILTER (WHERE ${NET} AND sellerid IS NULL), 0)               AS net_gmv_own,
    COALESCE(SUM(gross) FILTER (WHERE ${NET} AND sellerid IS NOT NULL), 0)           AS net_gmv_marketplace,
    COALESCE(SUM(comm)  FILTER (WHERE ${NET} AND sellerid IS NOT NULL), 0)           AS commission,
    COALESCE(SUM(comm)  FILTER (WHERE ${NET} AND entryid IS NOT NULL), 0)            AS commission_posted,
    COUNT(*) FILTER (WHERE ${NET} AND sellerid IS NOT NULL AND (lstatus = 'unrated' OR (entryid IS NULL AND rate IS NULL))) AS unrated_items,
    COALESCE(SUM(COALESCE(costprice,0) * quantity) FILTER (WHERE ${NET} AND sellerid IS NULL), 0) AS cogs_own,
    COUNT(*) FILTER (WHERE ${NET} AND sellerid IS NULL AND COALESCE(costprice,0) = 0) AS missing_cost_items,
    COALESCE(SUM(quantity) FILTER (WHERE ${NET}), 0)                                 AS units,
    COUNT(DISTINCT orderid) FILTER (WHERE ${NET})                                    AS item_orders`;

const ORDERS_CTE = `
  ord AS (
    SELECT o.orderid, ${LOCAL_DAY}::text AS day, o.status, o.shippingamount, o.discountamount, o.taxamount,
           (SELECT SUM(s.carriercost) FROM shipping s WHERE s.orderid = o.orderid) AS shipcost,
           (SELECT COUNT(s.carriercost) FROM shipping s WHERE s.orderid = o.orderid) AS shipcost_entered,
           (SELECT COALESCE(SUM(rr.shippingrefunded), 0) FROM return_requests rr WHERE rr.orderid = o.orderid AND rr.status = 'refunded') AS shipref,
           -- the shipping row is not always updated when an admin changes the order status, so also go by status history and by a courier cost having been entered
           (EXISTS (SELECT 1 FROM shipping s WHERE s.orderid = o.orderid AND (s.shippingstatus IN ('shipped','out_for_delivery','delivered','returned') OR s.carriercost IS NOT NULL))
            OR EXISTS (SELECT 1 FROM orderstatushistory h WHERE h.orderid = o.orderid AND h.tostatus IN ('shipped','delivered'))) AS wasshipped
      FROM orders o
     WHERE ${LOCAL_DAY} BETWEEN $1::date AND $2::date
  )`;

const ORDER_NET = `status NOT IN ('cancelled','returned','refunded')`;
// A returned/refunded order that had already shipped still cost Deemona the courier, and the shipping charge was kept
// unless it was refunded too, so its shipping counts even though its goods no longer count as sales.
const SHIP_COUNTS = `(${ORDER_NET} OR (status IN ('returned','refunded') AND wasshipped))`;
const ORDER_MEASURES = `
    COUNT(*) FILTER (WHERE status <> 'cancelled')                                    AS placed_orders,
    COUNT(*) FILTER (WHERE status = 'cancelled')                                     AS cancelled_orders,
    COUNT(*) FILTER (WHERE ${ORDER_NET})                                             AS net_orders,
    COALESCE(SUM(GREATEST(shippingamount - shipref, 0)) FILTER (WHERE ${SHIP_COUNTS}), 0) AS shipping_charged,
    COALESCE(SUM(shipcost) FILTER (WHERE ${SHIP_COUNTS}), 0)                         AS shipping_cost,
    COUNT(*) FILTER (WHERE shipcost_entered = 0 AND ((${ORDER_NET} AND status IN ('shipped','delivered')) OR (status IN ('returned','refunded') AND wasshipped))) AS shipments_missing_cost,
    COALESCE(SUM(discountamount) FILTER (WHERE ${ORDER_NET}), 0)                     AS discounts,
    COALESCE(SUM(taxamount) FILTER (WHERE ${ORDER_NET}), 0)                          AS tax_collected`;

const itemAgg = (p, groupSelect = '', groupBy = '', extraJoin = '') =>
  query(`WITH ${ITEMS_CTE} SELECT ${groupSelect} ${ITEM_MEASURES} FROM priced ${extraJoin} ${groupBy}`, [p.from, p.to, TZ]);
const orderAgg = (p, groupSelect = '', groupBy = '') =>
  query(`WITH ${ORDERS_CTE} SELECT ${groupSelect} ${ORDER_MEASURES} FROM ord ${groupBy}`, [p.from, p.to, TZ]);

// ── shaping ───────────────────────────────────────────────────
// i = item aggregate row, o = order aggregate row (either may be missing -> zeros)
function figures(i = {}, o = {}) {
  const net = num(i.net_gmv), commission = num(i.commission);
  const gpOwn = num(i.net_gmv_own) - num(i.cogs_own);
  const shipCharged = num(o.shipping_charged), shipCost = num(o.shipping_cost), discounts = num(o.discounts);
  const margin = commission + gpOwn + shipCharged - shipCost - discounts;
  const netOrders = parseInt(o.net_orders || 0, 10);
  return {
    gmv: { placed: num(i.placed_gmv), cancelled: num(i.cancelled_gmv), returned: num(i.returned_gmv), net,
           net_own_stock: num(i.net_gmv_own), net_marketplace: num(i.net_gmv_marketplace) },
    commission: { total: commission, posted_in_ledger: num(i.commission_posted), estimated_not_yet_posted: num(commission - num(i.commission_posted)),
                  take_rate_pct: pct(commission, num(i.net_gmv_marketplace)), unrated_items: parseInt(i.unrated_items || 0, 10) },
    own_stock: { revenue: num(i.net_gmv_own), cost_of_goods: num(i.cogs_own), gross_profit: num(gpOwn), items_missing_cost_price: parseInt(i.missing_cost_items || 0, 10) },
    shipping: { charged: shipCharged, cost: shipCost, net: num(shipCharged - shipCost), shipments_missing_cost: parseInt(o.shipments_missing_cost || 0, 10) },
    discounts,
    tax_collected: num(o.tax_collected),
    contribution_margin: { amount: num(margin), pct_of_net_gmv: pct(margin, net) },
    orders: { placed: parseInt(o.placed_orders || 0, 10), net: netOrders, cancelled: parseInt(o.cancelled_orders || 0, 10),
              avg_order_value: netOrders ? num(net / netOrders) : 0, units: parseInt(i.units || 0, 10) },
  };
}

const NOTES = [
  'GMV is merchandise value at selling price, excluding GST and shipping. Net GMV removes cancelled, returned and refunded orders.',
  'Commission is the ledger amount once an order is accrued; before that it is an estimate from the current commission rules.',
  'Own-stock gross profit uses each product\'s cost price. Items with no cost price are counted as zero cost and flagged.',
  'Shipping cost is what the courier charged, entered per order; shipments without a cost entered are counted as missing, not as free. Returned or refunded orders that had shipped still count their courier cost and the shipping charge Deemona kept (their goods are excluded from GMV).',
  'Contribution margin = commission + own-stock gross profit + shipping charged - shipping cost - discounts. GST, payment-gateway fees, packaging and marketing are not included.',
];

// ── routes ────────────────────────────────────────────────────
router.get('/summary', authenticate, financeAdmin, periodRules, validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  const [[i], [o]] = await Promise.all([itemAgg(p), orderAgg(p)]);
  ok(res, { period: { from: p.from, to: p.to, days: p.days, timezone: TZ }, ...figures(i, o), notes: NOTES });
}));

async function dailyRows(p) {
  const [items, orders] = await Promise.all([
    itemAgg(p, 'day,', 'GROUP BY day'), orderAgg(p, 'day,', 'GROUP BY day')]);
  const key = r => String(r.day).slice(0, 10);   // day is selected as text, so the server's own time zone cannot shift it
  const im = new Map(items.map(r => [key(r), r])), om = new Map(orders.map(r => [key(r), r]));
  const out = [];
  for (let d = p.from; d <= p.to; d = addDays(d, 1)) {
    const f = figures(im.get(d), om.get(d));
    out.push({ day: d, net_gmv: f.gmv.net, gmv_placed: f.gmv.placed, commission: f.commission.total, own_stock_gross_profit: f.own_stock.gross_profit,
               shipping_charged: f.shipping.charged, shipping_cost: f.shipping.cost, discounts: f.discounts,
               contribution_margin: f.contribution_margin.amount, orders: f.orders.net });
  }
  return out;
}
router.get('/daily', authenticate, financeAdmin, periodRules, validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  ok(res, { period: { from: p.from, to: p.to, timezone: TZ }, days: await dailyRows(p) });
}));

async function sellerRows(p) {
  const rows = await itemAgg(p, 'sellerid,', 'GROUP BY sellerid');
  const names = await query('SELECT sellerid, businessname FROM sellers');
  const nm = new Map(names.map(s => [s.sellerid, s.businessname]));
  return rows.map(r => {
    const f = figures(r, {});
    return { sellerid: r.sellerid, seller: r.sellerid == null ? 'Deemona (own stock)' : (nm.get(r.sellerid) || `Seller #${r.sellerid}`),
             net_gmv: f.gmv.net, returned_gmv: f.gmv.returned, return_rate_pct: pct(f.gmv.returned, f.gmv.net + f.gmv.returned),
             commission: f.commission.total, own_stock_gross_profit: f.own_stock.gross_profit, units: f.orders.units, orders: parseInt(r.item_orders || 0, 10) };
  }).sort((a, b) => b.net_gmv - a.net_gmv);
}
router.get('/by-seller', authenticate, financeAdmin, periodRules, validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  ok(res, { period: { from: p.from, to: p.to, timezone: TZ }, sellers: await sellerRows(p) });
}));

async function categoryRows(p) {
  const rows = await itemAgg(p, 'categoryid,', 'GROUP BY categoryid');
  const names = await query('SELECT categoryid, categoryname FROM categories');
  const nm = new Map(names.map(c => [c.categoryid, c.categoryname]));
  return rows.map(r => {
    const f = figures(r, {});
    return { categoryid: r.categoryid, category: nm.get(r.categoryid) || 'Uncategorised', net_gmv: f.gmv.net, returned_gmv: f.gmv.returned,
             commission: f.commission.total, own_stock_gross_profit: f.own_stock.gross_profit, units: f.orders.units };
  }).sort((a, b) => b.net_gmv - a.net_gmv);
}
router.get('/by-category', authenticate, financeAdmin, periodRules, validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  ok(res, { period: { from: p.from, to: p.to, timezone: TZ }, categories: await categoryRows(p) });
}));

// CSV export of any breakdown.  GET /api/finance/export.csv?groupBy=day|seller|category&from=&to=
const csvCell = v => { if (typeof v === 'number') return String(v); const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : (/^[=+\-@]/.test(s) ? `'${s}` : s); };
router.get('/export.csv', authenticate, financeAdmin, [...periodRules, q('groupBy').optional().isIn(['day', 'seller', 'category'])], validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  const groupBy = req.query.groupBy || 'day';
  const rows = groupBy === 'seller' ? await sellerRows(p) : groupBy === 'category' ? await categoryRows(p) : await dailyRows(p);
  if (!rows.length) { res.type('text/csv').send('No data\n'); return; }
  const cols = Object.keys(rows[0]);
  const csv = [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\n') + '\n';
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="deemona-${groupBy}-${p.from}_to_${p.to}.csv"` }).send(csv);
}));

// ── courier cost capture ──────────────────────────────────────
// Shipped / delivered orders that have no courier cost entered yet.
router.get('/shipping-costs', authenticate, financeAdmin, periodRules, validate, wrap(async (req, res) => {
  const p = period(req); if (p.error) return fail(res, p.error, 400);
  const rows = await query(
    `WITH ${ORDERS_CTE}
     SELECT ord.orderid, ord.day, ord.status, ord.shippingamount AS charged,
            (SELECT s.carrier FROM shipping s WHERE s.orderid = ord.orderid LIMIT 1) AS carrier
       FROM ord WHERE (ord.status IN ('shipped','delivered') OR (ord.status IN ('returned','refunded') AND ord.wasshipped)) AND ord.shipcost_entered = 0
      ORDER BY ord.orderid DESC LIMIT 200`, [p.from, p.to, TZ]);
  ok(res, { period: { from: p.from, to: p.to }, orders: rows.map(r => ({ orderid: r.orderid, day: String(r.day).slice(0, 10), status: r.status, charged: num(r.charged), carrier: r.carrier })) });
}));

router.put('/shipping-costs/:orderId', authenticate, financeAdmin,
  [param('orderId').isInt({ min: 1 }), body('cost').isFloat({ min: 0, max: 1000000 }), body('carrier').optional({ nullable: true }).trim().isLength({ max: 80 })], validate,
  wrap(async (req, res) => {
    const orderId = parseInt(req.params.orderId, 10), cost = num(req.body.cost), carrier = req.body.carrier || null;
    const exists = await query('SELECT 1 FROM orders WHERE orderid=$1', [orderId]);
    if (!exists.length) return fail(res, 'Order not found', 404);
    const prevCost = (await query('SELECT carriercost FROM shipping WHERE orderid=$1 LIMIT 1', [orderId]))[0];
    const upd = await query('UPDATE shipping SET carriercost=$1, carrier=COALESCE($2,carrier), updatedat=NOW() WHERE orderid=$3 RETURNING shippingid', [cost, carrier, orderId]);
    if (!upd.length) await query("INSERT INTO shipping(orderid, shippingstatus, carrier, carriercost) VALUES($1,'pending',$2,$3)", [orderId, carrier, cost]);
    await audit.record(req, { action: 'shipping.cost_entered', entityType: 'order', entityId: orderId, amount: cost,
      before: prevCost ? { carrierCost: prevCost.carriercost === null ? null : Number(prevCost.carriercost) } : null, after: { carrierCost: cost, carrier } });
    ok(res, { orderid: orderId, carriercost: cost });
  }));

module.exports = router;
