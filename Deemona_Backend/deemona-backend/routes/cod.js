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
const audit = require('../services/audit');
const files = require('../services/fileStore');

// Money-changing actions need a finance admin; viewing stays open to every admin role.
const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Finance access (admin or super_admin) required', 403);

const money = v => Math.round(Number(v || 0) * 100) / 100;
const one = async (sql, p) => (await query(sql, p))[0];
const TOLERANCE = 0.5;                                          // rupees a payout may differ by before it counts as a mismatch
const numEnv = (name, def) => { const v = parseFloat(process.env[name]); return Number.isFinite(v) && v >= 0 ? v : def; };
const APPROVAL_LIMIT = () => numEnv('COD_WRITEOFF_APPROVAL_LIMIT', 1000);   // a difference above this needs a second finance admin
const EVIDENCE_LIMIT = () => numEnv('COD_WRITEOFF_EVIDENCE_LIMIT', 500);    // a difference above this needs supporting evidence
const REASONS = ['courier_deduction', 'weight_discrepancy', 'lost_or_damaged_in_transit', 'fee_difference', 'rounding', 'courier_overpaid', 'duplicate_payment', 'other'];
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
  const pend = await one("SELECT COUNT(*)::int AS n, COALESCE(SUM(amount),0) AS amount FROM cod_adjustments WHERE status='pending_approval'");
  const pending = { count: pend.n, amount: money(pend.amount) };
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
    pendingApprovals:   pending,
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
router.post('/admin/orders/:orderId/collected', limiters.write, authenticate, financeAdmin,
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
      await audit.record(req, { run, action: 'cod.collected', entityType: 'order', entityId: orderId, amount,
        before: { status: cur ? cur.status : 'awaiting' }, after: { status: 'collected', expected, carrier }, note: req.body.note || null });
      return { r };
    });
    if (row.locked) return fail(res, `This collection is already ${row.locked} and can no longer be changed`, 409);
    ok(res, { collection: row.r, variance: money(amount - expected), message: amount === expected ? 'Cash collection recorded' : `Recorded, but the amount differs from the order total by ₹${money(amount - expected)}` });
  }));

// The customer refused or could not be reached: there is no cash.
router.post('/admin/orders/:orderId/not-collected', limiters.write, authenticate, financeAdmin,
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
      await audit.record(req, { run, action: 'cod.not_collected', entityType: 'order', entityId: orderId, amount: money(chk.o.totalamount),
        before: { status: cur ? cur.status : 'awaiting' }, after: { status: 'not_collected' }, note: req.body.note });
      return { r };
    });
    if (out.locked) return fail(res, `Cash for this order is already ${out.locked}. Record this as a return instead.`, 409);
    ok(res, { collection: out.r, message: 'Recorded as not collected. Cancel the order or handle the returned parcel from Orders / Returns.' });
  }));

// The courier paid us a batch. Link it to the orders it covers and check the numbers.
router.post('/admin/remittances', limiters.write, authenticate, financeAdmin,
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
        await audit.record(req, { run, action: 'cod.payout_recorded', entityType: 'cod_payout', entityId: rem.remittanceid, amount: received,
          after: { carrier: rem.carrier, reference: rem.reference, collected, fee, expected, variance, status: matched ? 'matched' : 'mismatch', orders: ids } });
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
    `SELECT r.*, (SELECT COUNT(*)::int FROM cod_collections c WHERE c.remittanceid=r.remittanceid) AS ordercount,
            a.adjustmentid AS adjid, a.status AS adjstatus, a.reasoncode AS adjreason, a.amount AS adjamount, a.requestedby AS adjrequestedby
       FROM cod_remittances r
       LEFT JOIN LATERAL (SELECT * FROM cod_adjustments x WHERE x.remittanceid=r.remittanceid ORDER BY x.adjustmentid DESC LIMIT 1) a ON true
      ORDER BY r.receivedon DESC, r.remittanceid DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`);
  const others = await otherApprovers(req.user.id);
  rows.forEach(r => { r.canapprove = r.adjstatus === 'pending_approval' && ['admin', 'super_admin'].includes(req.user.role) && (r.adjrequestedby !== req.user.id || others === 0); });
  ok(res, { remittances: rows, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

router.get('/admin/remittances/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const r = await one('SELECT * FROM cod_remittances WHERE remittanceid=$1', [id]);
  if (!r) return fail(res, 'Payout not found', 404);
  const orders = await query('SELECT orderid, expectedamount, collectedamount, status, collectedon FROM cod_collections WHERE remittanceid=$1 ORDER BY orderid', [id]);
  ok(res, { ...r, orders });
}));

// ── RESOLVING A MISMATCHED PAYOUT ───────────────────────────────
// A mismatch cannot just be clicked away. Resolving it creates an adjustment that records the reason code, a written
// note, optional/required evidence, who asked and who approved. Small differences are approved on the spot; a difference
// above COD_WRITEOFF_APPROVAL_LIMIT waits for a DIFFERENT finance admin (or is self-approved and flagged when the
// requester is the only finance admin). Adjustments and their events are append-only history.
const otherApprovers = async (exceptAdminId) =>
  (await one("SELECT COUNT(*)::int AS n FROM adminusers WHERE isactive AND role IN ('admin','super_admin') AND adminid<>$1", [exceptAdminId])).n;

// Close the payout: the orders become remitted and the remittance resolved. Runs inside the caller's transaction.
async function applyResolution(run, rem, adj, approverId, how) {
  await run("UPDATE cod_remittances SET status='resolved', note=COALESCE(note||' | ','')||$2 WHERE remittanceid=$1",
    [rem.remittanceid, `Resolved (${adj.reasoncode}, adjustment #${adj.adjustmentid}): ${adj.note}`]);
  await run("UPDATE cod_collections SET status='remitted', updatedat=NOW() WHERE remittanceid=$1 AND status='disputed'", [rem.remittanceid]);
  await run("UPDATE cod_adjustments SET status='approved', approvedby=$2, approvedat=NOW(), selfapproved=$3 WHERE adjustmentid=$1",
    [adj.adjustmentid, approverId, how === 'self_approved']);
}

const money2 = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

router.post('/admin/remittances/:id/resolve', limiters.write, authenticate, financeAdmin,
  [param('id').isInt(),
   body('reasonCode').isIn(REASONS).withMessage('Choose a reason'),
   body('note').isString().trim().isLength({ min: 10, max: 500 }).withMessage('Please explain what happened (at least 10 characters)'),
   body('evidenceFileId').optional({ nullable: true, checkFalsy: true }).isUUID()], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id), { reasonCode } = req.body, note = req.body.note.trim();
    if (reasonCode === 'other' && note.length < 20) return fail(res, 'For the reason "other", please describe it in at least 20 characters', 422);
    const others = await otherApprovers(req.user.id);
    const out = await tx(async run => {
      const [rem] = await run('SELECT * FROM cod_remittances WHERE remittanceid=$1 FOR UPDATE', [id]);
      if (!rem) return { code: 404, error: 'Payout not found' };
      if (rem.status !== 'mismatch') return { code: 409, error: `A ${rem.status} payout has nothing to resolve` };
      const [pend] = await run("SELECT adjustmentid FROM cod_adjustments WHERE remittanceid=$1 AND status='pending_approval'", [id]);
      if (pend) return { code: 409, error: `Adjustment #${pend.adjustmentid} is already waiting for approval` };
      const variance = money(rem.variance), amount = Math.abs(variance);
      if (amount > EVIDENCE_LIMIT() && !req.body.evidenceFileId) return { code: 422, error: `A difference above ${money2(EVIDENCE_LIMIT())} needs supporting evidence (courier statement, email or screenshot)` };
      if (req.body.evidenceFileId) {
        const [f] = await run("SELECT fileid FROM stored_files WHERE fileid=$1 AND kind='cod_evidence'", [req.body.evidenceFileId]);
        if (!f) return { code: 422, error: 'The evidence file was not found. Upload it again.' };
      }
      const requiresApproval = amount > APPROVAL_LIMIT();
      const [adj] = await run(
        `INSERT INTO cod_adjustments(remittanceid, kind, amount, reasoncode, note, evidencefileid, status, requiresapproval, requestedby)
         VALUES($1,$2,$3,$4,$5,$6,'pending_approval',$7,$8) RETURNING *`,
        [id, variance < 0 ? 'shortfall' : 'overpayment', amount, reasonCode, note, req.body.evidenceFileId || null, requiresApproval, req.user.id]);
      await run("INSERT INTO cod_adjustment_events(adjustmentid, event, actorid, note) VALUES($1,'requested',$2,$3)", [adj.adjustmentid, req.user.id, note]);
      await audit.record(req, { run, action: 'cod.writeoff_requested', entityType: 'cod_payout', entityId: id, amount,
        before: { status: 'mismatch', variance }, after: { adjustmentId: adj.adjustmentid, reasonCode, requiresApproval, hasEvidence: !!req.body.evidenceFileId }, note });
      if (!requiresApproval || others === 0) {
        const how = requiresApproval ? 'self_approved' : 'auto_approved';
        await applyResolution(run, rem, adj, req.user.id, how);
        await run("INSERT INTO cod_adjustment_events(adjustmentid, event, actorid, note) VALUES($1,$2,$3,$4)",
          [adj.adjustmentid, how, req.user.id, requiresApproval ? 'Approved by the requester: no other finance admin exists' : `Within the ${money2(APPROVAL_LIMIT())} limit`]);
        await audit.record(req, { run, action: 'cod.writeoff_approved', entityType: 'cod_payout', entityId: id, amount,
          before: { status: 'mismatch' }, after: { status: 'resolved', adjustmentId: adj.adjustmentid, how, approverId: req.user.id }, note });
        return { adj, applied: true, how };
      }
      return { adj, applied: false };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, out.applied
      ? { adjustmentId: out.adj.adjustmentid, status: 'approved', applied: true, selfApproved: out.how === 'self_approved',
          message: out.how === 'self_approved' ? 'Resolved. You are the only finance admin, so this was approved by you and is flagged in the history.' : 'Resolved. The linked orders are now remitted.' }
      : { adjustmentId: out.adj.adjustmentid, status: 'pending_approval', applied: false,
          message: `A difference of ${money2(out.adj.amount)} is above ${money2(APPROVAL_LIMIT())}, so a different finance admin must approve it before the payout is resolved.` }, 201);
  }));

router.post('/admin/adjustments/:id/approve', limiters.write, authenticate, financeAdmin,
  [param('id').isInt(), body('note').optional({ nullable: true }).isString().isLength({ max: 500 })], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const others = await otherApprovers(req.user.id);
    const out = await tx(async run => {
      const [adj] = await run('SELECT * FROM cod_adjustments WHERE adjustmentid=$1 FOR UPDATE', [id]);
      if (!adj) return { code: 404, error: 'Adjustment not found' };
      if (adj.status !== 'pending_approval') return { code: 409, error: `This adjustment is already ${adj.status}` };
      const mine = adj.requestedby === req.user.id;
      if (mine && others > 0) return { code: 403, error: 'You requested this write-off, so a different finance admin must approve it' };
      const [rem] = await run('SELECT * FROM cod_remittances WHERE remittanceid=$1 FOR UPDATE', [adj.remittanceid]);
      if (!rem || rem.status !== 'mismatch') return { code: 409, error: 'The payout is no longer waiting to be resolved' };
      const how = mine ? 'self_approved' : 'approved';
      await applyResolution(run, rem, adj, req.user.id, how);
      await run("UPDATE cod_adjustments SET decisionnote=$2 WHERE adjustmentid=$1", [id, req.body.note || null]);
      await run('INSERT INTO cod_adjustment_events(adjustmentid, event, actorid, note) VALUES($1,$2,$3,$4)', [id, how, req.user.id, req.body.note || null]);
      await audit.record(req, { run, action: 'cod.writeoff_approved', entityType: 'cod_payout', entityId: adj.remittanceid, amount: adj.amount,
        before: { status: 'mismatch' }, after: { status: 'resolved', adjustmentId: id, how, requestedBy: adj.requestedby, approverId: req.user.id }, note: req.body.note || null });
      return { ok: true, how };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, { status: 'approved', message: 'Approved. The linked orders are now remitted.' });
  }));

router.post('/admin/adjustments/:id/reject', limiters.write, authenticate, financeAdmin,
  [param('id').isInt(), body('note').isString().trim().isLength({ min: 5, max: 500 }).withMessage('Please say why (at least 5 characters)')], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id);
    const out = await tx(async run => {
      const [adj] = await run('SELECT * FROM cod_adjustments WHERE adjustmentid=$1 FOR UPDATE', [id]);
      if (!adj) return { code: 404, error: 'Adjustment not found' };
      if (adj.status !== 'pending_approval') return { code: 409, error: `This adjustment is already ${adj.status}` };
      await run("UPDATE cod_adjustments SET status='rejected', approvedby=$2, approvedat=NOW(), decisionnote=$3 WHERE adjustmentid=$1", [id, req.user.id, req.body.note.trim()]);
      await run("INSERT INTO cod_adjustment_events(adjustmentid, event, actorid, note) VALUES($1,'rejected',$2,$3)", [id, req.user.id, req.body.note.trim()]);
      await audit.record(req, { run, action: 'cod.writeoff_rejected', entityType: 'cod_payout', entityId: adj.remittanceid, amount: adj.amount,
        before: { status: 'pending_approval' }, after: { status: 'rejected', adjustmentId: id, requestedBy: adj.requestedby }, note: req.body.note.trim() });
      return { ok: true };
    });
    if (out.error) return fail(res, out.error, out.code);
    ok(res, { status: 'rejected', message: 'Rejected. The payout stays disputed; it can be resolved again with a new request.' });
  }));

// History of one payout's adjustments, oldest event first.
router.get('/admin/remittances/:id/adjustments', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const adjustments = await query(
    `SELECT a.*, (SELECT email FROM adminusers u WHERE u.adminid=a.requestedby) AS requestedbyemail,
            (SELECT email FROM adminusers u WHERE u.adminid=a.approvedby) AS approvedbyemail,
            f.filename AS evidencename
       FROM cod_adjustments a LEFT JOIN stored_files f ON f.fileid=a.evidencefileid WHERE a.remittanceid=$1 ORDER BY a.adjustmentid`, [id]);
  const ids = adjustments.map(a => a.adjustmentid);
  const events = ids.length ? await query(
    `SELECT e.*, (SELECT email FROM adminusers u WHERE u.adminid=e.actorid) AS actoremail FROM cod_adjustment_events e WHERE e.adjustmentid = ANY($1::int[]) ORDER BY e.eventid`, [ids]) : [];
  const others = await otherApprovers(req.user.id);
  adjustments.forEach(a => {
    a.events = events.filter(e => e.adjustmentid === a.adjustmentid);
    a.canapprove = a.status === 'pending_approval' && ['admin', 'super_admin'].includes(req.user.role) && (a.requestedby !== req.user.id || others === 0);
  });
  ok(res, { adjustments });
}));

// Supporting evidence (courier statement, email, screenshot): private and encrypted like KYC documents.
router.post('/admin/evidence', limiters.write, authenticate, financeAdmin, files.receiveSafe('cod_evidence'), wrap(async (req, res) => {
  let saved;
  try { saved = await files.save({ kind: 'cod_evidence', ownertype: 'admin', ownerid: req.user.id, file: req.file }); }
  catch (e) { return fail(res, e.message, e.status || 500); }
  await audit.record(req, { action: 'cod.evidence_uploaded', entityType: 'file', entityId: saved.fileid, note: req.file.originalname });
  ok(res, { fileId: saved.fileid, filename: files.cleanName(req.file.originalname), size: saved.sizebytes }, 201);
}));

router.get('/admin/evidence/:fileId', authenticate, financeAdmin, [param('fileId').isUUID()], validate, wrap(async (req, res) => {
  const f = await files.load(req.params.fileId);
  if (!f || f.meta.kind !== 'cod_evidence') return fail(res, 'Evidence file not found', 404);
  files.logAccess(req.params.fileId, 'admin', req.user.id, req.ip);
  files.sendFile(res, f, { download: false });
}));

module.exports = router;
