// routes/fraud.js — admin review of risky orders (mounted at /api/fraud)
'use strict';
const router = require('express').Router();
const { body, param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { assessOrder, LIMITS } = require('../services/fraud');
const { ok, fail, wrap, validate, authenticate, adminOnly, toInt, paginate } = require('../middleware');

const one = async (sql, p) => (await query(sql, p))[0];
const parse = r => ({ ...r, reasons: (() => { try { return JSON.parse(r.reasons || '[]'); } catch { return []; } })() });

// Review queue. Default = orders waiting for a decision, worst first.
router.get('/admin/queue', authenticate, adminOnly,
  [q('status').optional().isIn(['pending', 'cleared', 'blocked', 'all']), q('level').optional().isIn(['medium', 'high'])], validate,
  wrap(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const status = req.query.status || 'pending';
    const where = [status === 'all' ? "r.reviewstatus <> 'none'" : 'r.reviewstatus = $1'];
    const params = status === 'all' ? [] : [status];
    if (req.query.level) { params.push(req.query.level); where.push(`r.level = $${params.length}`); }
    const total = (await one(`SELECT COUNT(*)::int AS n FROM order_risk r WHERE ${where.join(' AND ')}`, params)).n;
    const rows = await query(
      `SELECT r.*, o.status AS orderstatus, o.totalamount, o.paymentmethod, o.orderdate,
              c.customerid, c.firstname, c.lastname, c.email
         FROM order_risk r JOIN orders o ON o.orderid=r.orderid JOIN customers c ON c.customerid=o.customerid
        WHERE ${where.join(' AND ')} ORDER BY r.score DESC, o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
    const counts = await query("SELECT reviewstatus, COUNT(*)::int AS n FROM order_risk WHERE reviewstatus <> 'none' GROUP BY reviewstatus");
    ok(res, { orders: rows.map(parse), counts: Object.fromEntries(counts.map(c => [c.reviewstatus, c.n])), limits: LIMITS(),
              pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  }));

// One order's risk detail, with the customer's recent history so the admin can judge.
router.get('/admin/orders/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const r = await one(
    `SELECT r.*, o.status AS orderstatus, o.totalamount, o.paymentmethod, o.shippingaddress, o.orderdate, o.customerid
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE r.orderid=$1`, [id]);
  if (!r) return fail(res, 'No risk assessment for this order', 404);
  const history = await query(
    `SELECT orderid, status, totalamount, paymentmethod, orderdate FROM orders WHERE customerid=$1 AND orderid<>$2 ORDER BY orderdate DESC LIMIT 10`, [r.customerid, id]);
  ok(res, { ...parse(r), history });
}));

// Re-run the rules for an order (e.g. after rules or limits changed). Admin decisions are kept.
router.post('/admin/orders/:id/rescore', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const r = await assessOrder(toInt(req.params.id));
  if (!r) return fail(res, 'Order not found', 404);
  ok(res, r);
}));

// Decide: clear (looks fine) or block (cancel the order and put the stock back).
router.post('/admin/orders/:id/review', authenticate, adminOnly,
  [param('id').isInt(), body('decision').isIn(['clear', 'block']), body('note').optional({ nullable: true }).isString().isLength({ max: 1000 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const { decision } = req.body, note = (req.body.note || '').trim();
    if (decision === 'block' && !note) return fail(res, 'Please add a note explaining why the order is blocked', 422);
    const cur = await one('SELECT reviewstatus FROM order_risk WHERE orderid=$1', [id]);
    if (!cur) return fail(res, 'No risk assessment for this order', 404);
    if (cur.reviewstatus === 'none') return fail(res, 'This order was scored low risk and does not need a review', 409);
    if (cur.reviewstatus !== 'pending') return fail(res, `This order was already ${cur.reviewstatus}`, 409);

    let cancelled = null;
    if (decision === 'block') {
      const commerce = require('./commerce');
      cancelled = await commerce.cancelOrder({ orderId: id, allowed: commerce.PRE_SHIPMENT, actor: `admin:${req.user.id}`, note: `Blocked by fraud review: ${note}` });
      if (cancelled.error && cancelled.code === 404) return fail(res, cancelled.error, 404);
    }
    const next = decision === 'clear' ? 'cleared' : 'blocked';
    const upd = await one(
      `UPDATE order_risk SET reviewstatus=$1, reviewnote=$2, reviewedby=$3, reviewedat=NOW(), updatedat=NOW()
        WHERE orderid=$4 AND reviewstatus='pending' RETURNING orderid`, [next, note || null, req.user.id, id]);
    if (!upd) return fail(res, 'Someone else just reviewed this order. Reload and try again.', 409);
    if (decision === 'clear') {
      // Release an order that was held only because of the fraud check.
      const rel = await query("UPDATE orders SET status='pending', updatedat=NOW() WHERE orderid=$1 AND status='on_hold' RETURNING orderid", [id]);
      if (rel.length) await query("INSERT INTO orderstatushistory(orderid,fromstatus,tostatus,changedby,note,changedat) VALUES($1,'on_hold','pending',$2,'Cleared in fraud review',NOW())", [id, `admin:${req.user.id}`]).catch(() => {});
    }
    ok(res, {
      reviewstatus: next,
      orderCancelled: !!cancelled?.cancelled,
      warning: cancelled && !cancelled.cancelled && !cancelled.already ? `Marked blocked, but the order could not be cancelled: ${cancelled.error}. Handle it from Orders.` : undefined,
    });
  }));

module.exports = router;
