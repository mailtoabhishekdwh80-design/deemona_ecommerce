// routes/adminTools.js — small admin-only maintenance tools (mounted at /api/admin)
'use strict';
const router = require('express').Router();
const { body, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, paginate } = require('../middleware');
const audit = require('../services/audit');

const one = async (sql, p) => (await query(sql, p))[0];
const fullAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

// ── ORDER COUNTER ───────────────────────────────────────────────
// Order numbers come from a database counter (the orders id sequence). Counters never go back on their own,
// so after you delete test orders before launch the next real order would start at, say, #57.
// "Reset" moves the counter back to just above the highest order that still exists. It can NEVER go lower than that,
// so it cannot reuse a number that belongs to a real order (which would break payments, invoices and tracking).
async function counterState() {
  const seq = (await one("SELECT pg_get_serial_sequence('orders','orderid') AS s")).s;
  const st  = await one('SELECT COALESCE(MAX(orderid),0)::int AS maxid, COUNT(*)::int AS orders FROM orders');
  const cur = await one(`SELECT last_value::bigint AS last, is_called FROM ${seq}`);
  const nextId = cur.is_called ? Number(cur.last) + 1 : Number(cur.last);
  return { sequence: seq, nextOrderId: nextId, highestOrderId: st.maxid, orderCount: st.orders, safeResetTo: st.maxid + 1, needsReset: nextId > st.maxid + 1 };
}

router.get('/order-counter', authenticate, fullAdmin, wrap(async (req, res) => {
  const { sequence, ...state } = await counterState();
  ok(res, state);
}));

router.post('/order-counter/reset', authenticate, fullAdmin,
  [body('confirm').equals('RESET ORDER COUNTER').withMessage('Type RESET ORDER COUNTER to confirm')], validate,
  wrap(async (req, res) => {
    const before = await counterState();
    if (!before.needsReset) return ok(res, { changed: false, message: `Nothing to reset: the next order number is already #${before.nextOrderId}.`, nextOrderId: before.nextOrderId });
    // setval(seq, n, false) makes n the next value handed out. n is max+1, so it can never collide with an existing order.
    await query('SELECT setval(?::regclass, ?::bigint, false)', [before.sequence, before.safeResetTo]);
    await audit.record(req, { action: 'orders.counter_reset', entityType: 'order_counter', entityId: null, before: { nextOrderId: before.nextOrderId }, after: { nextOrderId: before.safeResetTo } });
    console.warn(`[admin] order counter reset by admin ${req.user.id}: next #${before.nextOrderId} -> #${before.safeResetTo}`);
    ok(res, { changed: true, previousNext: before.nextOrderId, nextOrderId: before.safeResetTo, message: `Next order will be #${before.safeResetTo}.` });
  })
);

// ── FINANCIAL AUDIT LOG (read-only) ─────────────────────────────
// Every money-affecting action is written to financial_audit_log by services/audit.js. The table refuses UPDATE and DELETE.
router.get('/audit-log', authenticate, fullAdmin,
  [q('from').optional({ checkFalsy: true }).isISO8601(), q('to').optional({ checkFalsy: true }).isISO8601(),
   q('actorId').optional({ checkFalsy: true }).isInt(), q('action').optional({ checkFalsy: true }).isString().isLength({ max: 60 }),
   q('entityType').optional({ checkFalsy: true }).isString().isLength({ max: 30 }), q('entityId').optional({ checkFalsy: true }).isString().isLength({ max: 40 })], validate,
  wrap(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [], p = [];
    const add = (cond, v) => { p.push(v); where.push(cond.replace('?', '$' + p.length)); };
    if (req.query.action)     add(req.query.action.endsWith('.') ? 'action LIKE ?' : 'action = ?', req.query.action.endsWith('.') ? req.query.action + '%' : req.query.action);
    if (req.query.entityType) add('entitytype = ?', req.query.entityType);
    if (req.query.entityId)   add('entityid = ?', req.query.entityId);
    if (req.query.actorId)    add('actorid = ?', parseInt(req.query.actorId, 10));
    if (req.query.from)       add('occurredat >= ?::date', req.query.from);
    if (req.query.to)         add("occurredat < (?::date + 1)", req.query.to);
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = (await one(`SELECT COUNT(*)::int AS n FROM financial_audit_log ${w}`, p)).n;
    const rows = await query(
      `SELECT auditid, occurredat, actortype, actorid, actorrole, actoremail, action, entitytype, entityid, amount, beforevalue, aftervalue, note, ip
         FROM financial_audit_log ${w} ORDER BY auditid DESC LIMIT ${limit} OFFSET ${offset}`, p);
    const actions = (await query('SELECT DISTINCT action FROM financial_audit_log ORDER BY action')).map(r => r.action);
    ok(res, { entries: rows, actions, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  }));

module.exports = router;
