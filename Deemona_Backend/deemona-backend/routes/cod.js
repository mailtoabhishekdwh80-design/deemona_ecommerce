// routes/cod.js — Cash-on-delivery reconciliation (admin only, mounted at /api/cod)
//
// With COD the courier takes cash from the customer and pays it to us later, in batches, minus a fee.
// This tracks every COD order through that chain so you can see what cash is still out there:
//   delivered, nothing recorded  ->  "awaiting"      (the courier delivered; nobody has confirmed the cash yet)
//   record the collection        ->  collected       (the courier holds the cash)
//   record the courier's payout  ->  remitted        (amounts matched)  or  disputed (the payout did not add up)
//   customer refused / unreachable -> not_collected  (no cash exists; handle the returned parcel as usual)
// No money moves in this system; it only records what you confirm.
'use strict';
const router = require('express').Router();
const { body, param, query: q } = require('express-validator');
const pool = require('../config/db');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, adminOnly, limiters, toInt, paginate } = require('../middleware');

const money = v => Math.round(Number(v || 0) * 100) / 100;
const one = async (sql, p) => (await query(sql, p))[0];
const TOLERANCE = 0.5;                                          // rupees a payout may differ by before it counts as a mismatch
const OVERDUE_DAYS = Math.max(1, parseInt(process.env.COD_REMIT_DAYS || '10', 10) || 10);

async function tx(fn) {
  const conn = await pool.getConnection();
  const c = conn.getClient();
  const run = async (sql, params = []) => (await c.query(sql, params)).rows;
  try {
    await c.query('BEGIN');
    await c.query("SET LOCAL lock_timeout = '8s'");
    const out = await fn(run);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    try { await c.query('ROLLBACK'); } catch { /* connection gone */ }
    throw e;
  } finally { conn.release(); }
}

const DELIVERED_ON = 'COALESCE(s.actualdeliverydate::timestamp, o.updatedat)';

router.get('/admin/summary', authenticate, adminOnly, wrap(async (req, res) => {
  const awaiting = await one(
    `SELECT COUNT(*)::int AS n, COALESCE(SUM(o.totalamount),0) AS amount, COALESCE(MAX(EXTRACT(DAY FROM NOW() - ${DELIVERED_ON})),0)::int AS oldestdays
       FROM orders o LEFT JOIN shipping s ON s.orderid=o.orderid
      WHERE LOWER(o.paymentmethod)='cod' AND o.status='delivered' AND NOT EXISTS (SELECT 1 FROM cod_collections cc WHERE cc.orderid=o.orderid)`);
  const by = await query(
    `SELECT status, COUNT(*)::int AS n, COALESCE(SUM(collectedamount),0) AS amount,
            COALESCE(MAX(EXTRACT(DAY FROM NOW() - COALESCE(collectedon::timestamp, createdat))),0)::int AS oldestdays,
            COUNT(*) FILTER (WHERE COALESCE(collectedon::timestamp, createdat) < NOW() - make_interval(days => $1))::int AS overdue
       FROM cod_collections GROUP BY status`, [OVERDUE_DAYS]);
  const get = s => by.find(r => r.status === s) || { n: 0, amount: 0, oldestdays: 0, overdue: 0 };
  const c = get('collected');
  // Cash that actually reached us (net of courier fees), and what was written off on resolved payouts.
  const paid = await one(
    `SELECT COALESCE(SUM(amountreceived),0) AS received, COALESCE(SUM(fee),0) AS fees,
            COALESCE(SUM(-variance) FILTER (WHERE status='resolved' AND variance<0),0) AS shortfall
       FROM cod_remittances`);
  ok(res, {
    awaitingCollection: { orders: awaiting.n, amount: money(awaiting.amount), oldestDays: awaiting.oldestdays },
    withCourier:        { orders: c.n, amount: money(c.amount), oldestDays: c.oldestdays, overdueOrders: c.overdue, overdueAfterDays: OVERDUE_DAYS },
    remitted:           { orders: get('remitted').n, amount: money(paid.received), collectedAmount: money(get('remitted').amount), fees: money(paid.fees), writtenOff: money(paid.shortfall) },
    disputed:           { orders: get('disputed').n, amount: money(get('disputed').amount) },
    notCollected:       { orders: get('not_collected').n },
    // Everything we are still owed in cash: not yet confirmed, or sitting with the courier, or in dispute.
    totalOutstanding:   money(Number(awaiting.amount) + Number(c.amount) + Number(get('disputed').amount)),
  });
}));

router.get('/admin/orders', authenticate, adminOnly,
  [q('status').optional().isIn(['awaiting', 'collected', 'remitted', 'disputed', 'not_collected'])], validate,
  wrap(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const status = req.query.status || 'awaiting';
    const lim = `LIMIT ${Number(limit)} OFFSET ${Number(offset)}`;
    if (status === 'awaiting') {
      const where = `LOWER(o.paymentmethod)='cod' AND o.status='delivered' AND NOT EXISTS (SELECT 1 FROM cod_collections cc WHERE cc.orderid=o.orderid)`;
      const total = (await one(`SELECT COUNT(*)::int AS n FROM orders o WHERE ${where}`)).n;
      const rows = await query(
        `SELECT o.orderid, o.totalamount AS expectedamount, o.orderdate, ${DELIVERED_ON} AS deliveredon, s.carrier, c.firstname, c.lastname,
                EXTRACT(DAY FROM NOW() - ${DELIVERED_ON})::int AS days
           FROM orders o LEFT JOIN shipping s ON s.orderid=o.orderid JOIN customers c ON c.customerid=o.customerid
          WHERE ${where} ORDER BY deliveredon ASC ${lim}`);
      return ok(res, { orders: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
    }
    const total = (await one('SELECT COUNT(*)::int AS n FROM cod_collections WHERE status=$1', [status])).n;
    const rows = await query(
      `SELECT cc.*, c.firstname, c.lastname, rm.reference AS remittancereference, rm.carrier AS remittancecarrier,
              EXTRACT(DAY FROM NOW() - COALESCE(cc.collectedon::timestamp, cc.createdat))::int AS days
         FROM cod_collections cc JOIN orders o ON o.orderid=cc.orderid JOIN customers c ON c.customerid=o.customerid
         LEFT JOIN cod_remittances rm ON rm.remittanceid=cc.remittanceid
        WHERE cc.status=$1 ORDER BY COALESCE(cc.collectedon::timestamp, cc.createdat) ASC ${lim}`, [status]);
    ok(res, { orders: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  }));

const orderChecks = async orderId => {
  const o = await one('SELECT orderid, status, totalamount, paymentmethod FROM orders WHERE orderid=$1', [orderId]);
  if (!o) return { error: 'Order not found', code: 404 };
  if (String(o.paymentmethod || '').toLowerCase() !== 'cod') return { error: 'This is not a cash-on-delivery order', code: 409 };
  if (o.status === 'cancelled') return { error: 'This order is cancelled', code: 409 };
  return { o };
};

// The courier delivered and took the cash.
router.post('/admin/orders/:orderId/collected', limiters.write, authenticate, adminOnly,
  [param('orderId').isInt(), body('amount').optional({ nullable: true }).isFloat({ min: 0 }), body('collectedOn').optional({ nullable: true }).isISO8601(),
   body('carrier').optional({ nullable: true }).isString().isLength({ max: 100 }), body('note').optional({ nullable: true }).isString().isLength({ max: 500 })], validate,
  wrap(async (req, res) => {
    const orderId = toInt(req.params.orderId);
    const chk = await orderChecks(orderId);
    if (chk.error) return fail(res, chk.error, chk.code);
    if (chk.o.status !== 'delivered') return fail(res, `Only a delivered order can have its cash collected (this one is ${chk.o.status})`, 409);
    const expected = money(chk.o.totalamount);
    const amount = req.body.amount != null ? money(req.body.amount) : expected;
    const carrier = req.body.carrier || (await one('SELECT carrier FROM shipping WHERE orderid=$1', [orderId]))?.carrier || null;
    const row = await tx(async run => {
      const [cur] = await run('SELECT status FROM cod_collections WHERE orderid=$1 FOR UPDATE', [orderId]);
      if (cur && ['remitted', 'disputed'].includes(cur.status)) return { locked: cur.status };
      const [r] = await run(
        `INSERT INTO cod_collections(orderid, expectedamount, collectedamount, status, carrier, collectedon, note, recordedby)
         VALUES($1,$2,$3,'collected',$4,COALESCE($5::date,CURRENT_DATE),$6,$7)
         ON CONFLICT (orderid) DO UPDATE SET collectedamount=EXCLUDED.collectedamount, status='collected', carrier=COALESCE(EXCLUDED.carrier,cod_collections.carrier),
           collectedon=EXCLUDED.collectedon, note=EXCLUDED.note, recordedby=EXCLUDED.recordedby, updatedat=NOW()
         RETURNING *`, [orderId, expected, amount, carrier, req.body.collectedOn || null, req.body.note || null, req.user.id]);
      // The cash exists now, so the customer's payment counts as paid.
      await run("UPDATE payments SET paymentstatus='completed', paymentdate=NOW(), updatedat=NOW() WHERE orderid=$1 AND paymentstatus IN ('pending','initiated')", [orderId]);
      await run("UPDATE orders SET paymentstatus='completed', updatedat=NOW() WHERE orderid=$1", [orderId]);
      return { r };
    });
    if (row.locked) return fail(res, `This collection is already ${row.locked} and can no longer be changed`, 409);
    ok(res, { collection: row.r, variance: money(amount - expected), message: amount === expected ? 'Cash collection recorded' : `Recorded, but the amount differs from the order total by ₹${money(amount - expected)}` });
  }));

// The customer refused or could not be reached: there is no cash.
router.post('/admin/orders/:orderId/not-collected', limiters.write, authenticate, adminOnly,
  [param('orderId').isInt(), body('note').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Please say what happened'), body('carrier').optional({ nullable: true }).isString().isLength({ max: 100 })], validate,
  wrap(async (req, res) => {
    const orderId = toInt(req.params.orderId);
    const chk = await orderChecks(orderId);
    if (chk.error) return fail(res, chk.error, chk.code);
    const out = await tx(async run => {
      const [cur] = await run('SELECT status FROM cod_collections WHERE orderid=$1 FOR UPDATE', [orderId]);
      if (cur && cur.status !== 'not_collected') return { locked: cur.status };
      const [r] = await run(
        `INSERT INTO cod_collections(orderid, expectedamount, collectedamount, status, carrier, note, recordedby)
         VALUES($1,$2,0,'not_collected',$3,$4,$5)
         ON CONFLICT (orderid) DO UPDATE SET note=EXCLUDED.note, recordedby=EXCLUDED.recordedby, updatedat=NOW() RETURNING *`,
        [orderId, money(chk.o.totalamount), req.body.carrier || null, req.body.note, req.user.id]);
      return { r };
    });
    if (out.locked) return fail(res, `Cash for this order is already ${out.locked}. Record this as a return instead.`, 409);
    ok(res, { collection: out.r, message: 'Recorded as not collected. Cancel the order or handle the returned parcel from Orders / Returns.' });
  }));

// The courier paid us a batch. Link it to the orders it covers and check the numbers.
router.post('/admin/remittances', limiters.write, authenticate, adminOnly,
  [body('carrier').isString().trim().isLength({ min: 1, max: 100 }), body('reference').isString().trim().isLength({ min: 1, max: 100 }),
   body('amountReceived').isFloat({ min: 0 }), body('fee').optional({ nullable: true }).isFloat({ min: 0 }),
   body('receivedOn').optional({ nullable: true }).isISO8601(), body('note').optional({ nullable: true }).isString().isLength({ max: 500 }),
   body('orderIds').isArray({ min: 1, max: 500 })], validate,
  wrap(async (req, res) => {
    const ids = [...new Set(req.body.orderIds.map(toInt))];
    if (ids.some(i => !i)) return fail(res, 'orderIds must be order numbers', 422);
    const received = money(req.body.amountReceived), fee = money(req.body.fee);
    try {
      const out = await tx(async run => {
        const rows = await run('SELECT orderid, status, collectedamount FROM cod_collections WHERE orderid = ANY($1::int[]) FOR UPDATE', [ids]);
        const have = new Map(rows.map(r => [r.orderid, r]));
        const missing = ids.filter(i => !have.has(i));
        const wrong = rows.filter(r => r.status !== 'collected').map(r => `#${r.orderid} (${r.status})`);
        if (missing.length || wrong.length) return { bad: [missing.length ? `no collection recorded for ${missing.map(i => '#' + i).join(', ')}` : null, wrong.length ? `not in "collected" state: ${wrong.join(', ')}` : null].filter(Boolean).join('; ') };
        const collected = money(rows.reduce((s, r) => s + Number(r.collectedamount), 0));
        const expected = money(collected - fee);
        const variance = money(received - expected);
        const matched = Math.abs(variance) <= TOLERANCE;
        const [rem] = await run(
          `INSERT INTO cod_remittances(carrier, reference, amountreceived, fee, expectedamount, variance, status, receivedon, note, createdby)
           VALUES($1,$2,$3,$4,$5,$6,$7,COALESCE($8::date,CURRENT_DATE),$9,$10) RETURNING *`,
          [req.body.carrier.trim(), req.body.reference.trim(), received, fee, expected, variance, matched ? 'matched' : 'mismatch', req.body.receivedOn || null, req.body.note || null, req.user.id]);
        await run('UPDATE cod_collections SET status=$1, remittanceid=$2, updatedat=NOW() WHERE orderid = ANY($3::int[])', [matched ? 'remitted' : 'disputed', rem.remittanceid, ids]);
        return { rem, collected, matched };
      });
      if (out.bad) return fail(res, `Cannot reconcile: ${out.bad}`, 409);
      ok(res, { remittance: out.rem, collected: out.collected, matched: out.matched,
        message: out.matched ? 'Payout matches. All linked orders are now remitted.'
          : `Payout is ₹${Math.abs(out.rem.variance)} ${out.rem.variance < 0 ? 'short' : 'over'}. The orders are marked disputed until you resolve it.` }, 201);
    } catch (e) {
      if (e.code === '23505') return fail(res, 'This payout reference was already entered for that courier', 409);
      throw e;
    }
  }));

router.get('/admin/remittances', authenticate, adminOnly, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const total = (await one('SELECT COUNT(*)::int AS n FROM cod_remittances')).n;
  const rows = await query(
    `SELECT r.*, (SELECT COUNT(*)::int FROM cod_collections c WHERE c.remittanceid=r.remittanceid) AS ordercount
       FROM cod_remittances r ORDER BY r.receivedon DESC, r.remittanceid DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`);
  ok(res, { remittances: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

router.get('/admin/remittances/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const r = await one('SELECT * FROM cod_remittances WHERE remittanceid=$1', [id]);
  if (!r) return fail(res, 'Payout not found', 404);
  const orders = await query('SELECT orderid, expectedamount, collectedamount, status, collectedon FROM cod_collections WHERE remittanceid=$1 ORDER BY orderid', [id]);
  ok(res, { ...r, orders });
}));

// A mismatch that was looked into (courier corrected it, or the difference is accepted as a loss).
router.post('/admin/remittances/:id/resolve', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('note').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Please say how this was resolved')], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const done = await tx(async run => {
      const [r] = await run('SELECT status FROM cod_remittances WHERE remittanceid=$1 FOR UPDATE', [id]);
      if (!r) return { code: 404, error: 'Payout not found' };
      if (r.status !== 'mismatch') return { code: 409, error: `A ${r.status} payout has nothing to resolve` };
      await run("UPDATE cod_remittances SET status='resolved', note=COALESCE(note||' | ','')||$2 WHERE remittanceid=$1", [id, `Resolved: ${req.body.note}`]);
      await run("UPDATE cod_collections SET status='remitted', updatedat=NOW() WHERE remittanceid=$1 AND status='disputed'", [id]);
      return { ok: true };
    });
    if (done.error) return fail(res, done.error, done.code);
    ok(res, { message: 'Marked as resolved. The linked orders are now remitted.' });
  }));

module.exports = router;
