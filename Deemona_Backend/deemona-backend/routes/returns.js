// routes/returns.js — returns, refunds and disputes.
//
//   Customer  /api/returns/...           request a return, follow it, message, cancel, escalate a rejection
//   Admin     /api/returns/admin/...     review, approve / reject, mark received (+restock), record the refund
//   Seller    /api/sellers/me/returns    (in routes/sellers.js) read-only view of returns on their own items + comments
//
// Rules
//   * A request covers whole order lines. Delivered orders only, within RETURN_WINDOW_DAYS (default 7) of delivery;
//     "not_received" is also allowed on shipped orders.
//   * An order line can have only one live request at a time.
//   * Refund default = line amount + the line's share of GST - the line's share of any discount.
//     An admin may lower it, or raise it by at most the order's shipping charge.
//   * Refunds are RECORDED here. No money is moved by this system; the admin pays the customer through the
//     original payment channel and enters the reference.
//   * On refund: the lines become 'returned' (so reports and the seller ledger treat them as returned), unsettled
//     seller ledger rows are reversed, and settled rows are reported as needing a clawback.
'use strict';
const router = require('express').Router();
const { body, param, query: q } = require('express-validator');
const pool = require('../config/db');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, adminOnly, limiters, toInt, paginate } = require('../middleware');
const audit = require('../services/audit');
const refunds = require('../services/refunds');

const WINDOW_DAYS = Math.max(0, parseInt(process.env.RETURN_WINDOW_DAYS || '7', 10) || 7);
const REASONS = ['damaged', 'wrong_item', 'not_as_described', 'not_received', 'changed_mind', 'other'];
// Statuses in which a line is still tied up by a request (cancelled and final rejections free it again).
const LIVE = ['requested', 'approved', 'disputed', 'received', 'refunded'];

const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const one = async (sql, params) => (await query(sql, params))[0];

const customerOnly = (req, res, next) =>
  req.user?.role === 'customer' ? next() : fail(res, 'Please sign in with a customer account (admin accounts cannot use this).', 403);
const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

// Runs fn inside a transaction on one connection; fn gets (run) where run(sql, params) returns rows.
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
    try { await c.query('ROLLBACK'); } catch { /* connection already gone */ }
    throw e;
  } finally { conn.release(); }
}

const event = (run, returnid, actortype, actorid, kind, status, message) =>
  run('INSERT INTO return_events(returnid,actortype,actorid,kind,status,message) VALUES($1,$2,$3,$4,$5,$6)',
    [returnid, actortype, actorid ?? null, kind, status ?? null, message ?? null]);

// When the customer received the order (for the return window).
const DELIVERED_AT = `COALESCE(s.actualdeliverydate::timestamp,
    (SELECT MAX(h.changedat) FROM orderstatushistory h WHERE h.orderid=o.orderid AND h.tostatus='delivered'), o.updatedat)`;

// Line-level money for a request: what was sold, and what a fair refund is.
async function breakdown(run, returnid) {
  const [r] = await run(
    `SELECT rr.orderid, o.subtotal, o.taxamount, o.discountamount, o.shippingamount,
            (SELECT COALESCE(SUM(unitprice*quantity),0) FROM orderitems WHERE orderid=o.orderid) AS linesum,
            (SELECT COALESCE(SUM(itemamount),0) FROM return_items WHERE returnid=rr.returnid) AS itemtotal
     FROM return_requests rr JOIN orders o ON o.orderid=rr.orderid WHERE rr.returnid=$1`, [returnid]);
  if (!r) return null;
  const base = num(r.subtotal) > 0 ? num(r.subtotal) : num(r.linesum);
  const share = base > 0 ? num(r.itemtotal) / base : 0;
  const items = num(r.itemtotal);
  const tax = num(num(r.taxamount) * share);
  const discount = num(num(r.discountamount) * share);
  const suggested = Math.max(0, num(items + tax - discount));
  const shipping = num(r.shippingamount);
  return { items, tax, discount, suggested, shipping, max: num(suggested + shipping) };
}

const itemsOf = (ids) => query(
  `SELECT ri.returnid, ri.orderitemid, ri.productid, ri.quantity, ri.itemamount, p.name, p.sellerid, p.imageurls
   FROM return_items ri JOIN products p ON p.productid=ri.productid WHERE ri.returnid = ANY($1::int[]) ORDER BY ri.returnitemid`, [ids]);

const eventsOf = (returnid) => query(
  'SELECT eventid, actortype, kind, status, message, createdat FROM return_events WHERE returnid=$1 ORDER BY createdat, eventid', [returnid]);

// ═════════════════════ CUSTOMER ═════════════════════

// Which lines of an order can be returned right now?
router.get('/eligibility/:orderId', authenticate, customerOnly, [param('orderId').isInt()], validate, wrap(async (req, res) => {
  const orderId = toInt(req.params.orderId);
  const o = await one(
    `SELECT o.orderid, o.status, ${DELIVERED_AT} AS deliveredat,
            (${DELIVERED_AT} + ($3 * INTERVAL '1 day')) AS windowends
     FROM orders o LEFT JOIN shipping s ON s.orderid=o.orderid WHERE o.orderid=$1 AND o.customerid=$2`,
    [orderId, req.user.id, WINDOW_DAYS]);
  if (!o) return fail(res, 'Order not found', 404);
  const lines = await query(
    `SELECT oi.orderitemid, oi.productid, oi.quantity, oi.unitprice, oi.fulfillmentstatus, p.name,
            (SELECT rr.status FROM return_items ri JOIN return_requests rr ON rr.returnid=ri.returnid
              WHERE ri.orderitemid=oi.orderitemid AND rr.status = ANY($2::text[]) LIMIT 1) AS livestatus
     FROM orderitems oi JOIN products p ON p.productid=oi.productid WHERE oi.orderid=$1 ORDER BY oi.orderitemid`, [orderId, LIVE]);
  const delivered = o.status === 'delivered';
  const inWindow = delivered && new Date(o.windowends) >= new Date();
  const eligibleOrder = (delivered && inWindow) || o.status === 'shipped';
  ok(res, {
    orderStatus: o.status, windowDays: WINDOW_DAYS, windowEnds: delivered ? o.windowends : null, reasons: REASONS,
    canRequest: eligibleOrder,
    why: eligibleOrder ? null : delivered ? `The ${WINDOW_DAYS}-day return window for this order has ended.`
      : 'Returns can be requested once an order has been delivered.',
    items: lines.map(l => ({
      ...l, unitprice: num(l.unitprice),
      eligible: eligibleOrder && !l.livestatus && !['returned', 'cancelled'].includes(l.fulfillmentstatus || ''),
      livestatus: l.livestatus || null,
    })),
  });
}));

router.post('/', limiters.write, authenticate, customerOnly,
  [body('orderId').isInt(), body('reason').isIn(REASONS), body('description').optional({ nullable: true }).isString().isLength({ max: 2000 }),
   body('items').isArray({ min: 1, max: 50 }), body('items.*').isInt()], validate,
  wrap(async (req, res) => {
    const orderId = toInt(req.body.orderId);
    const wanted = [...new Set(req.body.items.map(toInt))];
    const description = (req.body.description || '').trim() || null;
    if (req.body.reason === 'other' && !description) return fail(res, 'Please describe the problem', 422);

    const o = await one(
      `SELECT o.orderid, o.status, ${DELIVERED_AT} AS deliveredat
       FROM orders o LEFT JOIN shipping s ON s.orderid=o.orderid WHERE o.orderid=$1 AND o.customerid=$2`, [orderId, req.user.id]);
    if (!o) return fail(res, 'Order not found', 404);
    const shippedOk = o.status === 'shipped' && req.body.reason === 'not_received';
    if (o.status !== 'delivered' && !shippedOk) return fail(res, 'Returns can only be requested for delivered orders', 409);
    if (o.status === 'delivered' && new Date(o.deliveredat).getTime() + WINDOW_DAYS * 86400000 < Date.now())
      return fail(res, `The ${WINDOW_DAYS}-day return window for this order has ended`, 409);

    const created = await tx(async run => {
      // Lock the order so two simultaneous requests cannot claim the same line.
      await run('SELECT orderid FROM orders WHERE orderid=$1 FOR UPDATE', [orderId]);
      const lines = await run(
        `SELECT oi.orderitemid, oi.productid, oi.quantity, oi.unitprice, oi.fulfillmentstatus FROM orderitems oi
         WHERE oi.orderid=$1 AND oi.orderitemid = ANY($2::int[])`, [orderId, wanted]);
      if (lines.length !== wanted.length) return { error: 'One or more items are not part of this order', code: 422 };
      if (lines.some(l => ['returned', 'cancelled'].includes(l.fulfillmentstatus || '')))
        return { error: 'One or more items were already returned or cancelled', code: 409 };
      const busy = await run(
        `SELECT 1 FROM return_items ri JOIN return_requests rr ON rr.returnid=ri.returnid
         WHERE ri.orderitemid = ANY($1::int[]) AND rr.status = ANY($2::text[]) LIMIT 1`, [wanted, LIVE]);
      if (busy.length) return { error: 'A return request already exists for one of these items', code: 409 };

      const [rr] = await run(
        `INSERT INTO return_requests(orderid,customerid,reason,description) VALUES($1,$2,$3,$4) RETURNING *`,
        [orderId, req.user.id, req.body.reason, description]);
      for (const l of lines)
        await run('INSERT INTO return_items(returnid,orderitemid,productid,quantity,itemamount) VALUES($1,$2,$3,$4,$5)',
          [rr.returnid, l.orderitemid, l.productid, l.quantity, num(l.unitprice * l.quantity)]);
      await event(run, rr.returnid, 'customer', req.user.id, 'status', 'requested', description);
      return { rr };
    });
    if (created.error) return fail(res, created.error, created.code);
    ok(res, created.rr, 201);
  }));

router.get('/mine', authenticate, customerOnly, [q('orderId').optional().isInt()], validate, wrap(async (req, res) => {
  const params = [req.user.id];
  let where = 'rr.customerid=$1';
  if (req.query.orderId) { params.push(toInt(req.query.orderId)); where += ` AND rr.orderid=$${params.length}`; }
  const rows = await query(`SELECT rr.* FROM return_requests rr WHERE ${where} ORDER BY rr.createdat DESC LIMIT 100`, params);
  const items = rows.length ? await itemsOf(rows.map(r => r.returnid)) : [];
  ok(res, rows.map(r => ({ ...r, items: items.filter(i => i.returnid === r.returnid) })));
}));

router.get('/mine/:id', authenticate, customerOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const rr = await one('SELECT * FROM return_requests WHERE returnid=$1 AND customerid=$2', [toInt(req.params.id), req.user.id]);
  if (!rr) return fail(res, 'Return request not found', 404);
  ok(res, { ...rr, items: await itemsOf([rr.returnid]), events: await eventsOf(rr.returnid) });
}));

router.post('/mine/:id/messages', limiters.write, authenticate, customerOnly,
  [param('id').isInt(), body('message').trim().isLength({ min: 1, max: 2000 })], validate, wrap(async (req, res) => {
    const rr = await one('SELECT returnid, status FROM return_requests WHERE returnid=$1 AND customerid=$2', [toInt(req.params.id), req.user.id]);
    if (!rr) return fail(res, 'Return request not found', 404);
    if (rr.status === 'cancelled') return fail(res, 'This request was cancelled', 409);
    await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,message) VALUES($1,'customer',$2,'message',$3)`, [rr.returnid, req.user.id, req.body.message]);
    ok(res, { message: 'Sent' }, 201);
  }));

router.post('/mine/:id/cancel', limiters.write, authenticate, customerOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const r = await one(`UPDATE return_requests SET status='cancelled', updatedat=NOW()
                       WHERE returnid=$1 AND customerid=$2 AND status IN ('requested','approved') RETURNING returnid`, [id, req.user.id]);
  if (!r) return fail(res, 'Only a request that is waiting for review or approved can be cancelled', 409);
  await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,status) VALUES($1,'customer',$2,'status','cancelled')`, [id, req.user.id]);
  ok(res, { message: 'Return request cancelled' });
}));

// A customer who disagrees with a rejection can escalate once; an admin then makes the final call.
router.post('/mine/:id/escalate', limiters.write, authenticate, customerOnly,
  [param('id').isInt(), body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Please explain why you disagree (at least 10 characters)')], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const r = await one(`UPDATE return_requests SET status='disputed', updatedat=NOW()
                         WHERE returnid=$1 AND customerid=$2 AND status='rejected' RETURNING returnid`, [id, req.user.id]);
    if (!r) return fail(res, 'Only a rejected request can be escalated, and only once', 409);
    await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,status,message) VALUES($1,'customer',$2,'status','disputed',$3)`, [id, req.user.id, req.body.message]);
    ok(res, { message: 'Escalated. An admin will review it again.' });
  }));

// ═════════════════════ ADMIN ═════════════════════

router.get('/admin/list', authenticate, adminOnly, [q('status').optional().isString()], validate, wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const params = [];
  let where = '1=1';
  if (req.query.status && req.query.status !== 'all') {
    if (req.query.status === 'open') where += ` AND rr.status IN ('requested','disputed')`;
    else { params.push(req.query.status); where += ` AND rr.status=$${params.length}`; }
  }
  const rows = await query(
    `SELECT rr.*, c.firstname, c.lastname, c.email,
            (SELECT COALESCE(SUM(itemamount),0) FROM return_items WHERE returnid=rr.returnid) AS itemtotal,
            (SELECT COUNT(*)::int FROM return_items WHERE returnid=rr.returnid) AS itemcount,
            (SELECT string_agg(DISTINCT COALESCE(s.businessname,'Deemona'),', ') FROM return_items ri JOIN products p ON p.productid=ri.productid
               LEFT JOIN sellers s ON s.sellerid=p.sellerid WHERE ri.returnid=rr.returnid) AS sellers
     FROM return_requests rr JOIN customers c ON c.customerid=rr.customerid
     WHERE ${where} ORDER BY (rr.status IN ('requested','disputed')) DESC, rr.createdat DESC
     LIMIT ${limit} OFFSET ${offset}`, params);
  const counts = await query('SELECT status, COUNT(*)::int AS n FROM return_requests GROUP BY status');
  ok(res, { rows, counts: Object.fromEntries(counts.map(c => [c.status, c.n])), page, limit });
}));

router.get('/admin/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const rr = await one(
    `SELECT rr.*, c.firstname, c.lastname, c.email, c.phonenumber, o.status AS orderstatus, o.paymentmethod, o.totalamount,
          EXISTS(SELECT 1 FROM payments gp WHERE gp.orderid=o.orderid AND gp.paymentgateway IN ('razorpay','stripe') AND gp.gatewaypaymentid IS NOT NULL AND gp.paymentstatus IN ('completed','partially_refunded')) AS paidonline
     FROM return_requests rr JOIN customers c ON c.customerid=rr.customerid JOIN orders o ON o.orderid=rr.orderid WHERE rr.returnid=$1`, [id]);
  if (!rr) return fail(res, 'Return request not found', 404);
  const items = (await itemsOf([id])).map(i => ({ ...i }));
  const names = await query('SELECT sellerid, businessname FROM sellers WHERE sellerid = ANY($1::int[])', [items.map(i => i.sellerid).filter(Boolean)]).catch(() => []);
  const run = async (sql, p) => query(sql, p);
  ok(res, {
    ...rr,
    items: items.map(i => ({ ...i, seller: i.sellerid ? (names.find(n => n.sellerid === i.sellerid)?.businessname || 'Seller') : 'Deemona' })),
    money: await breakdown(run, id),
    events: await eventsOf(id),
  });
}));

// approve / reject (from a fresh request, or from a customer's escalation)
router.post('/admin/:id/decision', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('decision').isIn(['approve', 'reject']), body('note').optional({ nullable: true }).isString().isLength({ max: 2000 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const note = (req.body.note || '').trim();
    if (req.body.decision === 'reject' && !note) return fail(res, 'Please give the customer a reason for rejecting', 422);
    const cur = await one('SELECT status FROM return_requests WHERE returnid=$1', [id]);
    if (!cur) return fail(res, 'Return request not found', 404);
    if (!['requested', 'disputed'].includes(cur.status)) return fail(res, `A ${cur.status} request cannot be decided`, 409);
    const next = req.body.decision === 'approve' ? 'approved' : cur.status === 'disputed' ? 'rejected_final' : 'rejected';
    const r = await one(`UPDATE return_requests SET status=$1, decisionnote=$2, decidedby=$3, updatedat=NOW()
                         WHERE returnid=$4 AND status=$5 RETURNING returnid`, [next, note || null, req.user.id, id, cur.status]);
    if (!r) return fail(res, 'Someone else just updated this request. Reload and try again.', 409);
    await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,status,message) VALUES($1,'admin',$2,'status',$3,$4)`, [id, req.user.id, next, note || null]);
    ok(res, { status: next });
  }));

// goods are back with us (optionally put them back in stock). Allowed after a refund too, since
// refunding first and receiving later is common; the request then stays "refunded".
router.post('/admin/:id/receive', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('restock').isBoolean(), body('note').optional({ nullable: true }).isString().isLength({ max: 2000 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const restock = req.body.restock === true || req.body.restock === 'true';
    const out = await tx(async run => {
      const [rr] = await run('SELECT status FROM return_requests WHERE returnid=$1 FOR UPDATE', [id]);
      if (!rr || !['approved', 'refunded'].includes(rr.status)) return null;
      if (rr.status === 'refunded') {
        const done = await run("SELECT 1 FROM return_events WHERE returnid=$1 AND status='received' LIMIT 1", [id]);
        if (done.length) return null;
        await run('UPDATE return_requests SET restocked=$2, updatedat=NOW() WHERE returnid=$1', [id, restock]);
      } else {
        await run("UPDATE return_requests SET status='received', restocked=$2, pickupstatus=CASE WHEN pickupstatus='scheduled' THEN 'picked_up' ELSE pickupstatus END, updatedat=NOW() WHERE returnid=$1", [id, restock]);
      }
      if (restock) await run(
        `UPDATE products p SET stockquantity = p.stockquantity + ri.quantity FROM return_items ri
         WHERE ri.returnid=$1 AND ri.productid=p.productid`, [id]);
      await event(run, id, 'admin', req.user.id, 'status', 'received', (req.body.note || '').trim() || (restock ? 'Received and restocked' : 'Received, not restocked'));
      return true;
    });
    if (!out) return fail(res, 'Only an approved or refunded request that has not been received yet can be marked received', 409);
    ok(res, { restocked: restock });
  }));


// ═════════════════════ PICKUP ═════════════════════
// Pickups are arranged and recorded by hand (no courier API is connected): the admin books the pickup with a courier
// and records the date, slot and tracking number here; the customer sees it on the return page.
//   none/failed/cancelled -> scheduled -> picked_up
//                         -> failed (customer unavailable etc.; can be scheduled again) or cancelled
const PICKUP_MAX_ATTEMPTS = 3;

router.post('/admin/:id/pickup', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('date').isISO8601().withMessage('Pickup date is required'),
   body('slot').optional({ nullable: true }).isString().isLength({ max: 40 }), body('carrier').optional({ nullable: true }).isString().isLength({ max: 100 }),
   body('tracking').optional({ nullable: true }).isString().isLength({ max: 100 }), body('address').optional({ nullable: true }).isString().isLength({ max: 500 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const date = String(req.body.date).slice(0, 10);
    if (date < new Date().toISOString().slice(0, 10)) return fail(res, 'The pickup date cannot be in the past', 422);
    const out = await tx(async run => {
      const [rr] = await run(
        `SELECT rr.status, rr.pickupstatus, rr.pickupaddress, o.shippingaddress FROM return_requests rr JOIN orders o ON o.orderid=rr.orderid WHERE rr.returnid=$1 FOR UPDATE OF rr`, [id]);
      if (!rr) return { code: 404, error: 'Return request not found' };
      if (rr.status !== 'approved') return { code: 409, error: `A pickup can only be arranged for an approved return (this one is ${rr.status})` };
      if (rr.pickupstatus === 'picked_up') return { code: 409, error: 'This return has already been picked up' };
      const address = (req.body.address || '').trim() || rr.pickupaddress || rr.shippingaddress || null;
      if (!address) return { code: 422, error: 'There is no pickup address on file. Please enter one.' };
      await run(`UPDATE return_requests SET pickupstatus='scheduled', pickupdate=$2, pickupslot=$3, pickupcarrier=$4, pickuptracking=$5, pickupaddress=$6, pickupnote=NULL, updatedat=NOW() WHERE returnid=$1`,
        [id, date, req.body.slot || null, req.body.carrier || null, req.body.tracking || null, address]);
      const when = new Date(date + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      await event(run, id, 'admin', req.user.id, 'message', null, `Pickup scheduled for ${when}${req.body.slot ? ` (${req.body.slot})` : ''}${req.body.carrier ? ` with ${req.body.carrier}` : ''}${req.body.tracking ? `, tracking ${req.body.tracking}` : ''}. Please keep the item packed and ready.`);
      return { ok: true };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, { pickupstatus: 'scheduled' });
  }));

router.post('/admin/:id/pickup/status', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('status').isIn(['picked_up', 'failed', 'cancelled']), body('note').optional({ nullable: true }).isString().isLength({ max: 500 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const { status } = req.body, note = (req.body.note || '').trim();
    if (status === 'failed' && !note) return fail(res, 'Please say why the pickup failed', 422);
    const out = await tx(async run => {
      const [rr] = await run('SELECT pickupstatus, pickupattempts FROM return_requests WHERE returnid=$1 FOR UPDATE', [id]);
      if (!rr) return { code: 404, error: 'Return request not found' };
      if (rr.pickupstatus !== 'scheduled') return { code: 409, error: 'Only a scheduled pickup can be updated' };
      const attempts = rr.pickupattempts + (status === 'failed' ? 1 : 0);
      await run(`UPDATE return_requests SET pickupstatus=$2::varchar, pickupattempts=$3::int, pickupnote=$4, pickedupat=CASE WHEN $2::varchar='picked_up' THEN NOW() ELSE pickedupat END, updatedat=NOW() WHERE returnid=$1`,
        [id, status, attempts, note || null]);
      const msg = status === 'picked_up' ? 'The item was picked up and is on its way back to us.'
        : status === 'failed' ? `The pickup attempt did not succeed${note ? `: ${note}` : ''}. ${attempts >= PICKUP_MAX_ATTEMPTS ? 'After repeated attempts we may ask you to send the item yourself.' : 'We will reschedule it.'}`
        : `The pickup was cancelled${note ? `: ${note}` : ''}.`;
      await event(run, id, 'admin', req.user.id, 'message', null, msg);
      return { ok: true, attempts };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, { pickupstatus: status, attempts: out.attempts, tooManyAttempts: status === 'failed' && out.attempts >= PICKUP_MAX_ATTEMPTS });
  }));

// The customer may correct the address while the return is approved and the item has not been collected yet.
router.post('/mine/:id/pickup-address', limiters.write, authenticate, customerOnly,
  [param('id').isInt(), body('address').isString().trim().isLength({ min: 10, max: 500 }).withMessage('Please enter the full pickup address')], validate,
  wrap(async (req, res) => {
    const upd = await one(
      `UPDATE return_requests SET pickupaddress=$3, updatedat=NOW()
        WHERE returnid=$1 AND customerid=$2 AND status='approved' AND pickupstatus <> 'picked_up' RETURNING returnid`,
      [toInt(req.params.id), req.user.id, req.body.address.trim()]);
    if (!upd) return fail(res, 'The pickup address can only be changed on an approved return that has not been collected yet', 409);
    await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,message) VALUES($1,'customer',$2,'message','Pickup address updated by the customer.')`, [upd.returnid, req.user.id]);
    ok(res, { message: 'Pickup address updated' });
  }));

// Record the refund (admin / super_admin only).
//   viaGateway=true  : the money is sent to the customer through Razorpay/Stripe now, and the gateway's refund id becomes the reference.
//                      Safe to retry: the same return + amount can never pay twice.
//   otherwise        : you paid the customer yourself (UPI, bank transfer) and enter the reference.
router.post('/admin/:id/refund', limiters.write, authenticate, financeAdmin,
  [param('id').isInt(), body('amount').isFloat({ min: 0 }), body('reference').optional({ nullable: true }).trim().isLength({ max: 100 }),
   body('viaGateway').optional().isBoolean(), body('note').optional({ nullable: true }).isString().isLength({ max: 2000 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const amount = num(req.body.amount);
    const viaGateway = req.body.viaGateway === true || req.body.viaGateway === 'true';
    let reference = (req.body.reference || '').trim();
    if (!viaGateway && !reference) return fail(res, 'Enter the refund reference (UPI/bank/gateway ID)', 422);
    let gatewayRefund = null;
    if (viaGateway) {
      if (!(amount > 0)) return fail(res, 'Enter an amount above zero', 422);
      const pre = await tx(async run => {
        const [rr] = await run('SELECT * FROM return_requests WHERE returnid=$1', [id]);
        if (!rr) return { error: 'Return request not found', code: 404 };
        if (!['approved', 'received'].includes(rr.status)) return { error: `A ${rr.status} request cannot be refunded (approve it first)`, code: 409 };
        const m = await breakdown(run, id);
        if (amount > m.max + 0.001) return { error: `Refund cannot exceed ₹${m.max.toFixed(2)} (items + GST − discount + shipping)`, code: 422 };
        const [pay] = await run(`SELECT paymentid FROM payments WHERE orderid=$1 AND paymentstatus IN ('completed','partially_refunded')
                                  AND paymentgateway IN ('razorpay','stripe') AND gatewaypaymentid IS NOT NULL ORDER BY paymentid DESC LIMIT 1`, [rr.orderid]);
        if (!pay) return { error: 'This order was not paid online, so there is nothing to send back through a gateway. Untick "Send through the payment gateway" and record the refund you paid yourself.', code: 422 };
        return { paymentId: pay.paymentid };
      });
      if (pre.error) return fail(res, pre.error, pre.code);
      try {
        const r = await refunds.issue({ paymentId: pre.paymentId, amount, reason: 'customer_request', returnId: id, idempotencyKey: `return-${id}-${Math.round(amount * 100)}`, who: req, note: req.body.note || null });
        gatewayRefund = r.refund;
      } catch (e) {
        if (e instanceof refunds.RefundError) return res.status(e.status).json({ success: false, error: e.message, ...(e.unconfirmed && { unconfirmed: true, refundId: e.refundId }) });
        throw e;
      }
      if (gatewayRefund.status === 'requested') return fail(res, 'A refund for this return was sent but the gateway has not confirmed it yet. Open Reconciliation → Refunds and press Check with gateway before trying again.', 409);
      reference = gatewayRefund.gatewayrefundid || `refund-${gatewayRefund.refundid}`;
    }
    const out = await tx(async run => {
      const [rr] = await run('SELECT * FROM return_requests WHERE returnid=$1 FOR UPDATE', [id]);
      if (!rr) return { error: 'Return request not found', code: 404 };
      if (!['approved', 'received'].includes(rr.status)) return { error: `A ${rr.status} request cannot be refunded (approve it first)`, code: 409 };
      const m = await breakdown(run, id);
      if (amount > m.max + 0.001) return { error: `Refund cannot exceed ₹${m.max.toFixed(2)} (items + GST − discount + shipping)`, code: 422 };

      // Anything refunded beyond items + GST - discount is shipping given back; reports use this to count the shipping kept.
      const shippingRefunded = Math.min(m.shipping, Math.max(0, num(amount - m.suggested)));
      await run(`UPDATE return_requests SET status='refunded', refundamount=$2, refundreference=$3, shippingrefunded=$5, refundedat=NOW(), updatedat=NOW(),
                   decidedby=COALESCE(decidedby,$4) WHERE returnid=$1`, [id, amount, reference, req.user.id, shippingRefunded]);
      await event(run, id, 'admin', req.user.id, 'status', 'refunded', `Refunded ₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (ref ${reference})${req.body.note ? ' — ' + req.body.note.trim() : ''}`);

      // Lines are now returned: reports and the seller ledger key off this.
      await run(`UPDATE orderitems SET fulfillmentstatus='returned' WHERE orderitemid IN (SELECT orderitemid FROM return_items WHERE returnid=$1)`, [id]);
      const left = await run(`SELECT 1 FROM orderitems WHERE orderid=$1 AND COALESCE(fulfillmentstatus,'') NOT IN ('returned','cancelled') LIMIT 1`, [rr.orderid]);
      if (!left.length) {
        const [o] = await run('SELECT status FROM orders WHERE orderid=$1 FOR UPDATE', [rr.orderid]);
        await run("UPDATE orders SET status='refunded', updatedat=NOW() WHERE orderid=$1", [rr.orderid]);
        await run(`INSERT INTO orderstatushistory(orderid,fromstatus,tostatus,changedby,note,changedat) VALUES($1,$2,'refunded',$3,$4,NOW())`,
          [rr.orderid, o.status, String(req.user.id), `Return #${id} refunded`]);
      }

      // Seller ledger: reverse what has not been paid out; report what has.
      let reversed = 0, clawback = [];
      const [{ exists }] = await run("SELECT to_regclass('seller_ledger') IS NOT NULL AS exists");
      if (exists) {
        reversed = (await run(`UPDATE seller_ledger SET status='reversed' WHERE status IN ('available','unrated')
                               AND orderitemid IN (SELECT orderitemid FROM return_items WHERE returnid=$1) RETURNING entryid`, [id])).length;
        clawback = await run(`SELECT entryid, sellerid, sellernet FROM seller_ledger WHERE status='settled'
                              AND orderitemid IN (SELECT orderitemid FROM return_items WHERE returnid=$1)`, [id]);
        if (clawback.length) await event(run, id, 'system', null, 'message', null,
          `Seller payout already settled for ${clawback.length} line(s): recover ₹${clawback.reduce((s, c) => s + num(c.sellernet), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} from the seller in the next settlement.`);
      }
      await audit.record(req, { run, action: 'return.refund_recorded', entityType: 'return', entityId: id, amount,
        before: { status: rr.status }, after: { status: 'refunded', reference, viaGateway, gatewayRefundId: gatewayRefund?.gatewayrefundid || null, orderId: rr.orderid, shippingRefunded, ledgerReversed: reversed, clawbackLines: clawback.length }, note: req.body.note || null });
      return { status: 'refunded', refunded: amount, ledgerReversed: reversed, clawback };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, out);
  }));

router.post('/admin/:id/messages', limiters.write, authenticate, adminOnly,
  [param('id').isInt(), body('message').trim().isLength({ min: 1, max: 2000 })], validate, wrap(async (req, res) => {
    const id = toInt(req.params.id);
    if (!await one('SELECT 1 AS x FROM return_requests WHERE returnid=$1', [id])) return fail(res, 'Return request not found', 404);
    await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,message) VALUES($1,'admin',$2,'message',$3)`, [id, req.user.id, req.body.message]);
    ok(res, { message: 'Sent' }, 201);
  }));

module.exports = router;
