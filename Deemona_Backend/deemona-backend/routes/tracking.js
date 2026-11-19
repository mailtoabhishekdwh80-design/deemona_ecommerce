// routes/tracking.js — shipment timeline.
//   GET  /api/orders/:id/tracking        the customer's own order (or any order for an admin): timeline, expected date, courier website
//   POST /api/admin/orders/:id/tracking  an admin adds a step or note (in transit, out for delivery, failed attempt, note)
// "Shipped" and "Delivered" are not added here: they come from changing the order's status, which keeps the order, stock and
// customer emails consistent. This route only adds the in-between steps.
'use strict';
const router = require('express').Router();
const { body, param } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, adminOnly, toInt } = require('../middleware');
const tracking = require('../services/tracking');

const ADMIN_ROLES = ['admin', 'super_admin', 'manager', 'support'];
const ADDABLE = ['in_transit', 'out_for_delivery', 'attempt_failed', 'note'];
const one = async (sql, p) => (await query(sql, p))[0];

router.get('/orders/:id/tracking', authenticate, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const admin = ADMIN_ROLES.includes(req.user.role);
  const o = await one(`SELECT orderid, status, orderdate FROM orders WHERE orderid=$1 ${admin ? '' : 'AND customerid=$2'}`, admin ? [id] : [id, req.user.id]);
  if (!o) return fail(res, 'Order not found', 404);
  ok(res, { orderId: o.orderid, orderStatus: o.status, placedAt: o.orderdate, ...(await tracking.timeline(id, { admin })) });
}));

router.post('/admin/orders/:id/tracking', authenticate, adminOnly, [
  param('id').isInt(),
  body('stage').isIn(ADDABLE).withMessage(`stage must be one of: ${ADDABLE.join(', ')}`),
  body('location').optional({ nullable: true }).isString().isLength({ max: 150 }),
  body('note').optional({ nullable: true }).isString().isLength({ max: 500 }),
  body('visible').optional().isBoolean(),
  body('trackingNumber').optional({ nullable: true }).isString().isLength({ max: 100 }),
  body('carrier').optional({ nullable: true }).isString().isLength({ max: 100 }),
], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const o = await one('SELECT status FROM orders WHERE orderid=$1', [id]);
  if (!o) return fail(res, 'Order not found', 404);
  if (!['shipped'].includes(o.status)) return fail(res, `Steps can only be added to a shipped order (this one is ${o.status}). Mark it shipped first.`, 409);
  const { stage, location, note } = req.body;
  if (stage === 'note' && !String(note || '').trim()) return fail(res, 'A note needs some text.', 422);
  if (req.body.trackingNumber || req.body.carrier) {
    await query('UPDATE shipping SET trackingnumber=COALESCE($1,trackingnumber), carrier=COALESCE($2,carrier), updatedat=NOW() WHERE orderid=$3',
      [String(req.body.trackingNumber || '').trim() || null, String(req.body.carrier || '').trim() || null, id]);
  }
  const ev = await tracking.addEvent(id, { stage, location, note, visible: req.body.visible !== false && req.body.visible !== 'false', source: 'admin', actorId: req.user.id });
  ok(res, { message: 'Step added.', event: { id: ev.eventid, stage: ev.stage } });
}));

module.exports = router;
