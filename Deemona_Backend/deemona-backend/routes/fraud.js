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

    let cancelled = null, refund = { status: 'none' };
    if (decision === 'block') {
      const commerce = require('./commerce');
      cancelled = await commerce.cancelOrder({ orderId: id, allowed: commerce.PRE_SHIPMENT, actor: `admin:${req.user.id}`, note: `Blocked by fraud review: ${note}` });
      if (cancelled.error && cancelled.code === 404) return fail(res, cancelled.error, 404);
      if (cancelled.cancelled && cancelled.restocked) refund = await require('../services/refunds').refundCancelledOrder(id, { actorType: 'admin', actorId: req.user.id, label: 'blocked in fraud review' });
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
      refund: { status: refund.status, amount: refund.amount || null },
      warning: cancelled && !cancelled.cancelled && !cancelled.already ? `Marked blocked, but the order could not be cancelled: ${cancelled.error}. Handle it from Orders.`
        : refund.status === 'failed' ? `Order blocked and cancelled, but the automatic refund failed (${refund.reason}). Refund the customer from Payments or Reconcile.` : undefined,
    });
  }));

// Analytics: how the rules are performing and what the review queue is catching. Read-only; changes nothing.
router.get('/admin/analytics', authenticate, adminOnly, [q('days').optional().isInt({ min: 7, max: 365 })], validate, wrap(async (req, res) => {
  const days = toInt(req.query.days) || 30;
  const W = "o.orderdate > NOW() - make_interval(days => $1::int)";
  const f = await one(
    `SELECT COUNT(*)::int AS scored,
            COUNT(*) FILTER (WHERE r.level='low')::int AS low, COUNT(*) FILTER (WHERE r.level='medium')::int AS medium, COUNT(*) FILTER (WHERE r.level='high')::int AS high,
            COUNT(*) FILTER (WHERE r.reviewstatus='pending')::int AS pending, COUNT(*) FILTER (WHERE r.reviewstatus='cleared')::int AS cleared, COUNT(*) FILTER (WHERE r.reviewstatus='blocked')::int AS blocked,
            COALESCE(SUM(o.totalamount) FILTER (WHERE r.reviewstatus='blocked'),0)::numeric AS blockedvalue,
            COALESCE(SUM(o.totalamount) FILTER (WHERE r.reviewstatus='pending'),0)::numeric AS pendingvalue,
            COALESCE(SUM(o.totalamount) FILTER (WHERE r.reviewstatus='cleared'),0)::numeric AS clearedvalue,
            AVG(EXTRACT(EPOCH FROM (r.reviewedat - o.orderdate))/3600) FILTER (WHERE r.reviewedat IS NOT NULL) AS avghours
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE ${W}`, [days]);
  // Pending is a "now" figure: the whole queue, not just this window.
  const pend = await one(
    `SELECT COUNT(*)::int AS n, COUNT(*) FILTER (WHERE o.orderdate < NOW() - INTERVAL '24 hours')::int AS over24,
            MAX(EXTRACT(EPOCH FROM (NOW() - o.orderdate))/3600) AS oldesthours
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE r.reviewstatus='pending'`);

  // Which rules fire, and how often the admin agreed with them (blocked / (blocked + cleared)).
  const rows = await query(`SELECT r.reasons, r.reviewstatus FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE ${W}`, [days]);
  const rules = {};
  for (const r of rows) {
    let rs = []; try { rs = JSON.parse(r.reasons || '[]'); } catch { /* ignore */ }
    for (const x of rs) {
      const k = (rules[x.code] ||= { code: x.code, fired: 0, blocked: 0, cleared: 0, pending: 0 });
      k.fired++;
      if (r.reviewstatus === 'blocked') k.blocked++; else if (r.reviewstatus === 'cleared') k.cleared++; else if (r.reviewstatus === 'pending') k.pending++;
    }
  }
  const ruleList = Object.values(rules).map(k => ({ ...k, agreedpct: k.blocked + k.cleared ? Math.round(100 * k.blocked / (k.blocked + k.cleared)) : null }))
    .sort((a, b) => b.fired - a.fired);

  // Did the orders that were NOT stopped go wrong anyway? Low-risk orders and flagged-but-cleared orders, side by side.
  const outcomes = await query(
    `SELECT CASE WHEN r.reviewstatus='none' THEN 'low' WHEN r.reviewstatus='cleared' THEN 'cleared' ELSE NULL END AS grp,
            COUNT(*)::int AS orders,
            COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM cod_collections cc WHERE cc.orderid=o.orderid AND cc.status='not_collected'))::int AS codfailed,
            COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM return_requests rr WHERE rr.orderid=o.orderid AND rr.status NOT IN ('cancelled','rejected_final')))::int AS returned,
            COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM return_requests rr WHERE rr.orderid=o.orderid AND rr.reason='not_received' AND rr.status NOT IN ('cancelled','rejected_final')))::int AS notreceived
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid
      WHERE ${W} AND r.reviewstatus IN ('none','cleared') GROUP BY 1`, [days]);
  const trend = await query(
    `SELECT to_char(date_trunc('day', o.orderdate),'YYYY-MM-DD') AS day, COUNT(*)::int AS scored,
            COUNT(*) FILTER (WHERE r.level <> 'low')::int AS flagged, COUNT(*) FILTER (WHERE r.reviewstatus='blocked')::int AS blocked
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE ${W} GROUP BY 1 ORDER BY 1`, [days]);
  const customers = await query(
    `SELECT c.customerid, c.firstname, c.lastname, c.email, COUNT(*)::int AS flagged,
            COUNT(*) FILTER (WHERE r.reviewstatus='blocked')::int AS blocked, SUM(o.totalamount)::numeric AS value
       FROM order_risk r JOIN orders o ON o.orderid=r.orderid JOIN customers c ON c.customerid=o.customerid
      WHERE ${W} AND r.level <> 'low' GROUP BY c.customerid, c.firstname, c.lastname, c.email
     HAVING COUNT(*) >= 2 ORDER BY COUNT(*) FILTER (WHERE r.reviewstatus='blocked') DESC, COUNT(*) DESC, SUM(o.totalamount) DESC LIMIT 10`, [days]);

  const reviewed = f.cleared + f.blocked;
  ok(res, {
    days,
    funnel: { scored: f.scored, low: f.low, medium: f.medium, high: f.high, flagged: f.medium + f.high, pending: f.pending, cleared: f.cleared, blocked: f.blocked,
              blockRatePct: reviewed ? Math.round(100 * f.blocked / reviewed) : null },
    money: { blocked: Number(f.blockedvalue), pending: Number(f.pendingvalue), cleared: Number(f.clearedvalue) },
    queue: { pendingNow: pend.n, overOneDay: pend.over24, oldestHours: pend.oldesthours === null ? null : Math.round(Number(pend.oldesthours)),
             avgReviewHours: f.avghours === null ? null : Math.round(Number(f.avghours) * 10) / 10 },
    rules: ruleList,
    outcomes: Object.fromEntries(outcomes.filter(o => o.grp).map(o => [o.grp, { orders: o.orders, codFailed: o.codfailed, returned: o.returned, notReceived: o.notreceived }])),
    trend, customers, limits: LIMITS(),
  });
}));

module.exports = router;
