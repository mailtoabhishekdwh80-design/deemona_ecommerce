// routes/support.js — admin side of customer support tickets (mounted at /api/admin/support).
// Tickets are raised by Deemona AI. Here an admin reads them, replies (the customer is emailed), adds private notes
// and moves them through open → in progress → waiting for customer → resolved → closed.
'use strict';
const router = require('express').Router();
const { body, param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, adminOnly, toInt } = require('../middleware');
const support = require('../services/support');
const { refOf, STATUSES, PRIORITIES } = support;

const one = async (sql, p) => (await query(sql, p))[0];
router.use(authenticate, adminOnly);

const SHAPE = t => ({
  id: t.ticketid, ref: refOf(t.ticketid), customerId: t.customerid, contactEmail: t.contactemail || t.customeremail || null,
  customerName: t.customername || null, verified: t.verified, orderId: t.orderid, category: t.category, priority: t.priority,
  urgentReason: t.urgentreason, status: t.status, subject: t.subject, summary: t.summary, source: t.source,
  acknowledgedAt: t.acknowledgedat, alertedAt: t.alertedat, createdAt: t.createdat, updatedAt: t.updatedat, resolvedAt: t.resolvedat,
  ...(t.replied !== undefined ? { teamReplied: t.replied } : {}),
});
const BASE = `SELECT t.*, c.email AS customeremail, TRIM(CONCAT(c.firstname,' ',COALESCE(c.lastname,''))) AS customername,
    EXISTS(SELECT 1 FROM support_messages m WHERE m.ticketid=t.ticketid AND m.author='admin' AND NOT m.internal) AS replied
  FROM support_tickets t LEFT JOIN customers c ON c.customerid=t.customerid`;

// GET /api/admin/support?status=open|active|all&priority=urgent&q=text&page=1
router.get('/', [q('priority').optional().isIn(PRIORITIES), q('status').optional().isString()], validate, wrap(async (req, res) => {
  const where = [], params = [];
  const add = v => { params.push(v); return `$${params.length}`; };
  const st = req.query.status || 'active';
  if (st === 'active') where.push("t.status IN ('open','in_progress','waiting_customer')");
  else if (STATUSES.includes(st)) where.push(`t.status=${add(st)}`);
  if (req.query.priority) where.push(`t.priority=${add(req.query.priority)}`);
  if (req.query.q) { const l = add(`%${String(req.query.q).slice(0, 80)}%`); where.push(`(t.subject ILIKE ${l} OR t.summary ILIKE ${l} OR c.email ILIKE ${l} OR t.contactemail ILIKE ${l} OR ('DT-' || LPAD(t.ticketid::text,6,'0')) ILIKE ${l})`); }
  const limit = 30, offset = (Math.max(1, toInt(req.query.page) || 1) - 1) * limit;
  const rows = await query(`${BASE} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY (t.priority='urgent' AND t.status IN ('open','in_progress','waiting_customer')) DESC, t.createdat DESC LIMIT ${limit} OFFSET ${offset}`, params);
  const counts = await one(`SELECT COUNT(*) FILTER (WHERE status IN ('open','in_progress','waiting_customer'))::int AS active,
      COUNT(*) FILTER (WHERE priority='urgent' AND status IN ('open','in_progress','waiting_customer'))::int AS urgent,
      COUNT(*) FILTER (WHERE status IN ('open','in_progress','waiting_customer') AND acknowledgedat IS NULL AND createdat < NOW() - INTERVAL '48 hours')::int AS overdue,
      COUNT(*) FILTER (WHERE status='resolved')::int AS resolved FROM support_tickets`);
  ok(res, { tickets: rows.map(SHAPE), counts });
}));

router.get('/:id', [param('id').isInt()], validate, wrap(async (req, res) => {
  const t = await one(`${BASE} WHERE t.ticketid=$1`, [toInt(req.params.id)]);
  if (!t) return fail(res, 'Ticket not found', 404);
  const messages = await query('SELECT messageid, author, authorid, body, internal, createdat FROM support_messages WHERE ticketid=$1 ORDER BY messageid', [t.ticketid]);
  let order = null;
  if (t.orderid) order = await one('SELECT orderid, status, paymentstatus, paymentmethod, totalamount, orderdate FROM orders WHERE orderid=$1', [t.orderid]);
  ok(res, { ticket: SHAPE(t), order, messages: messages.map(m => ({ id: m.messageid, author: m.author, authorId: m.authorid, body: m.body, internal: m.internal, at: m.createdat })) });
}));

// POST /api/admin/support/:id/reply { message, internal }
router.post('/:id/reply', [param('id').isInt(), body('message').isString().trim().isLength({ min: 1, max: 4000 }), body('internal').optional().isBoolean()], validate, wrap(async (req, res) => {
  const t = await one(`${BASE} WHERE t.ticketid=$1`, [toInt(req.params.id)]);
  if (!t) return fail(res, 'Ticket not found', 404);
  const internal = req.body.internal === true || req.body.internal === 'true';
  const to = t.customeremail || t.contactemail;
  if (!internal && !to) return fail(res, 'This ticket has no email address to reply to. Add a private note instead.', 409);
  if (!internal && t.status === 'closed') return fail(res, 'This ticket is closed. Reopen it before replying.', 409);
  await support.addMessage(t.ticketid, 'admin', req.user.id, req.body.message, internal);
  let emailed = false, emailError = null;
  if (!internal) {
    try { await require('../services/email').sendSupportReply({ to, ref: refOf(t.ticketid), subject: t.subject, message: req.body.message }); emailed = true; }
    catch (e) { emailError = String(e.message).slice(0, 160); await support.addMessage(t.ticketid, 'system', null, `The reply was saved but the email to the customer FAILED (${emailError}). The customer can still read it by asking Deemona AI for the ticket status.`, true); }
    await query(`UPDATE support_tickets SET updatedat=NOW(), acknowledgedat=COALESCE(acknowledgedat, NOW()), status = CASE WHEN status='open' THEN 'in_progress' ELSE status END WHERE ticketid=$1`, [t.ticketid]);
  } else await query('UPDATE support_tickets SET updatedat=NOW() WHERE ticketid=$1', [t.ticketid]);
  ok(res, { message: internal ? 'Private note saved.' : emailed ? 'Reply sent to the customer.' : 'Reply saved, but the email could not be sent.', emailed, emailError });
}));

// PATCH /api/admin/support/:id { status?, priority? }
router.patch('/:id', [param('id').isInt(), body('status').optional().isIn(STATUSES), body('priority').optional().isIn(PRIORITIES)], validate, wrap(async (req, res) => {
  const t = await one('SELECT * FROM support_tickets WHERE ticketid=$1', [toInt(req.params.id)]);
  if (!t) return fail(res, 'Ticket not found', 404);
  const { status, priority } = req.body;
  if (!status && !priority) return fail(res, 'Nothing to change', 400);
  const sets = ['updatedat=NOW()', 'acknowledgedat=COALESCE(acknowledgedat, NOW())'], params = [];
  const add = v => { params.push(v); return `$${params.length}`; };
  const notes = [];
  if (status && status !== t.status) {
    sets.push(`status=${add(status)}`); notes.push(`Status: ${t.status} → ${status}`);
    sets.push(status === 'resolved' || status === 'closed' ? 'resolvedat=COALESCE(resolvedat, NOW())' : 'resolvedat=NULL');
  }
  if (priority && priority !== t.priority) { sets.push(`priority=${add(priority)}`); notes.push(`Priority: ${t.priority} → ${priority}`); }
  if (!notes.length) return ok(res, { message: 'No change.' });
  params.push(t.ticketid);
  await query(`UPDATE support_tickets SET ${sets.join(', ')} WHERE ticketid=$${params.length}`, params);
  await support.addMessage(t.ticketid, 'system', req.user.id, `${notes.join('; ')} (by ${req.user.email || 'admin #' + req.user.id})`, true);
  ok(res, { message: 'Ticket updated.' });
}));

module.exports = router;
