// routes/payments.js — payment gateway routes (Razorpay primary, Stripe international), PostgreSQL.
//
// Rows come back from services/sql `query()` as plain objects with LOWERCASE keys (Postgres folds names),
// so every field below is lowercase. Numeric columns arrive as strings and are converted with num().
'use strict';
const router  = require('express').Router();
const { body, param } = require('express-validator');
const pool    = require('../config/db');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');
const PaymentService = require('../services/payment');
const EmailService   = require('../services/email');
const audit          = require('../services/audit');
const refunds        = require('../services/refunds');
const financeAdmin   = (req, res, next) => ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

const one = async (sql, params) => (await query(sql, params))[0];
const num = v => Math.round(parseFloat(v || 0) * 100) / 100;

// Customers pay for their own orders. An admin token must never be accepted here: admin and customer ids overlap.
const customerOnly = (req, res, next) =>
  req.user?.role === 'customer' ? next() : fail(res, 'Please sign in with a customer account to pay for an order.', 403);

// A gateway that has not been configured should read as "not set up", not as a server crash.
const notConfigured = e => /missing in \.env|not installed/i.test(e?.message || '');
const NOT_SET_UP = 'Online payment is not available right now. Please choose Cash on Delivery.';

const ORDER_PAYMENT_SQL = `
  SELECT o.orderid, o.totalamount, o.customerid, o.paymentmethod, o.status,
         p.paymentid, p.paymentstatus, p.gatewayorderid, p.amount, COALESCE(p.currency,'INR') AS currency,
         c.email, c.firstname, c.lastname, c.phonenumber
    FROM orders o
    INNER JOIN payments  p ON p.orderid   = o.orderid
    INNER JOIN customers c ON c.customerid = o.customerid
   WHERE o.orderid = ? AND o.customerid = ?`;

// POST /api/payments/initiate
router.post('/initiate', authenticate, customerOnly,
  [body('orderID').isInt({min:1}), body('gateway').optional().isIn(['razorpay','stripe'])], validate,
  wrap(async (req,res) => {
    const { orderID, gateway } = req.body;
    const o = await one(ORDER_PAYMENT_SQL, [toInt(orderID), req.user.id]);
    if (!o) return fail(res, 'Order not found', 404);
    if (!['pending','on_hold'].includes(o.status)) return fail(res, `Order is already ${o.status}`, 400);
    if (o.paymentstatus === 'completed') return fail(res, 'Payment already completed', 400);
    if (o.paymentmethod === 'cod') return ok(res, { gateway:'cod', message:'Cash on delivery — no payment gateway needed' });
    if (o.gatewayorderid) return ok(res, { reused:true, gatewayOrderID:o.gatewayorderid, keyID:process.env.RAZORPAY_KEY_ID, amount:num(o.totalamount), currency:o.currency });

    const useGateway = gateway || PaymentService.detectGateway(o.currency, o.paymentmethod);
    let gatewayData;
    try {
      if (useGateway === 'razorpay') {
        gatewayData = await PaymentService.razorpay_createOrder({ amount:num(o.totalamount), currency:o.currency, orderID:o.orderid, customerID:req.user.id });
        gatewayData.prefill = { name:`${o.firstname} ${o.lastname || ''}`.trim(), email:o.email, contact:o.phonenumber || '' };
      } else {
        gatewayData = await PaymentService.stripe_createPaymentIntent({ amount:num(o.totalamount), currency:o.currency.toLowerCase(), orderID:o.orderid, customerID:req.user.id });
      }
    } catch (e) {
      if (notConfigured(e)) { console.error('[PAYMENT] gateway not configured:', e.message); return fail(res, NOT_SET_UP, 503); }
      throw e;
    }

    const gwId = gatewayData.gatewayOrderID || gatewayData.paymentIntentID;
    await query("UPDATE payments SET gatewayorderid=?, paymentgateway=?, paymentstatus='initiated', updatedat=NOW() WHERE orderid=? AND paymentstatus='pending'",
      [gwId, useGateway, toInt(orderID)]);
    await query('INSERT INTO paymentattempts(paymentid,orderid,gatewayorderid,paymentmethod,status,amount,ipaddress,useragent) VALUES(?,?,?,?,?,?,?,?)',
      [o.paymentid, toInt(orderID), gwId || null, o.paymentmethod, 'initiated', num(o.totalamount), req.ip || null, req.headers['user-agent']?.slice(0,200) || null]);
    ok(res, gatewayData);
  })
);

async function recordFailedAttempt(o, gatewayPaymentID, code, reason) {
  try {
    await query('INSERT INTO paymentattempts(paymentid,orderid,gatewaypaymentid,status,amount,failurecode,failurereason) VALUES(?,?,?,?,?,?,?)',
      [o.paymentid, o.orderid, gatewayPaymentID || null, 'failed', num(o.amount), code, reason]);
  } catch (e) { console.error('[PAYMENT] could not record failed attempt:', e.message); }
}

// POST /api/payments/verify
router.post('/verify', authenticate, customerOnly,
  [body('orderID').isInt({min:1}), body('gateway').isIn(['razorpay','stripe']),
   body('gatewayOrderID').if(body('gateway').equals('razorpay')).notEmpty(),
   body('gatewayPaymentID').if(body('gateway').equals('razorpay')).notEmpty(),
   body('signature').if(body('gateway').equals('razorpay')).notEmpty(),
   body('paymentIntentID').if(body('gateway').equals('stripe')).notEmpty()], validate,
  wrap(async (req,res) => {
    const { orderID, gateway, gatewayOrderID, gatewayPaymentID, signature, paymentIntentID } = req.body;
    const o = await one(ORDER_PAYMENT_SQL, [toInt(orderID), req.user.id]);
    if (!o) return fail(res, 'Order not found', 404);
    if (o.paymentstatus === 'completed') return ok(res, { alreadyConfirmed:true, message:'Payment was already verified' });
    if (o.paymentmethod === 'cod') return fail(res, 'This is a cash-on-delivery order', 400);

    let gatewayResponse = null;
    try {
      if (gateway === 'razorpay') {
        // The signature must match the gateway order we created for THIS order, not just any valid pair.
        if (o.gatewayorderid && o.gatewayorderid !== gatewayOrderID) return fail(res, 'Payment does not belong to this order', 400);
        if (!PaymentService.razorpay_verifySignature({ gatewayOrderID, gatewayPaymentID, signature }))
          return fail(res, 'Payment signature verification failed', 400);
        try {
          gatewayResponse = await PaymentService.razorpay_fetchPayment(gatewayPaymentID);
          const gwAmt = gatewayResponse.amount / 100;
          if (Math.abs(gwAmt - num(o.amount)) > 1) {
            await recordFailedAttempt(o, gatewayPaymentID, 'amount_mismatch', `Gateway: ₹${gwAmt} vs DB: ₹${num(o.amount)}`);
            return fail(res, 'Payment amount mismatch — contact support', 400);
          }
        } catch (e) { console.warn('[PAYMENT] Could not fetch details:', e.message); }
      } else {
        const pi = await PaymentService.stripe_fetchPaymentIntent(paymentIntentID);
        gatewayResponse = pi;
        if (pi.status !== 'succeeded') return fail(res, `Payment not succeeded — Stripe status: ${pi.status}`, 400);
      }
    } catch (e) {
      if (notConfigured(e)) { console.error('[PAYMENT] gateway not configured:', e.message); return fail(res, NOT_SET_UP, 503); }
      throw e;
    }

    const ref = gateway === 'razorpay' ? gatewayPaymentID : paymentIntentID;
    const conn = await pool.getConnection();
    const c = conn.getClient();
    let confirmed = false;
    try {
      await c.query('BEGIN');
      // Only the first confirmation wins, so a verify call racing the gateway webhook cannot double-confirm.
      const upd = await c.query(
        `UPDATE payments SET paymentstatus='completed', gatewaypaymentid=$1, transactionreference=$1, gatewayresponse=$2,
                paymentdate=NOW(), capturedat=NOW(), updatedat=NOW()
          WHERE paymentid=$3 AND paymentstatus <> 'completed' RETURNING paymentid`,
        [ref, JSON.stringify(gatewayResponse || {}), o.paymentid]);
      if (upd.rows.length) {
        confirmed = true;
        await c.query("UPDATE orders SET status='confirmed', updatedat=NOW() WHERE orderid=$1 AND status IN ('pending','on_hold')", [toInt(orderID)]);
        await c.query('INSERT INTO paymentattempts(paymentid,orderid,gatewayorderid,gatewaypaymentid,status,amount,ipaddress) VALUES($1,$2,$3,$4,$5,$6,$7)',
          [o.paymentid, toInt(orderID), gateway === 'razorpay' ? gatewayOrderID : paymentIntentID, ref, 'completed', num(o.amount), req.ip || null]);
      }
      await c.query('COMMIT');
    } catch (e) { try { await c.query('ROLLBACK'); } catch { /* connection gone */ } throw e; }
    finally { conn.release(); }

    if (!confirmed) return ok(res, { alreadyConfirmed:true, message:'Payment was already verified' });

    // Confirmation email: never allowed to fail the payment (the money has already been taken).
    try {
      const od = await one('SELECT orderid, totalamount FROM orders WHERE orderid=?', [toInt(orderID)]);
      const items = await query('SELECT p.name, oi.quantity, oi.unitprice FROM orderitems oi JOIN products p ON p.productid=oi.productid WHERE oi.orderid=?', [toInt(orderID)]);
      EmailService.sendOrderConfirmation(
        { OrderID: od.orderid, TotalAmount: od.totalamount },
        { Email: o.email, FirstName: o.firstname },
        items.map(i => ({ ProductName: i.name, Quantity: i.quantity, UnitPrice: i.unitprice }))
      ).catch(e => console.error('[PAYMENT] confirmation email failed:', e.message));
    } catch (e) { console.error('[PAYMENT] confirmation email failed:', e.message); }

    ok(res, { message:'Payment verified and order confirmed', orderID:toInt(orderID), paymentID:o.paymentid, transactionReference:ref });
  })
);

// POST /api/payments/webhook  (the raw body is mounted in server.js; the gateway signs it)
router.post('/webhook', wrap(async (req,res) => {
  const monitor = require('../services/monitor');
  const rzpSig  = req.headers['x-razorpay-signature'];
  const strpSig = req.headers['stripe-signature'];
  if (rzpSig) {
    if (!PaymentService.razorpay_verifyWebhook(req.body, rzpSig)) { monitor.recordWebhook('razorpay', null, req.headers['x-razorpay-event-id'], 'rejected', 'Invalid signature'); return res.status(400).json({ error:'Invalid signature' }); }
    let event; try { event = JSON.parse(req.body.toString()); } catch (e) { monitor.recordWebhook('razorpay', null, req.headers['x-razorpay-event-id'], 'failed', 'Body is not valid JSON'); return res.status(400).json({ error:'Invalid body' }); }
    try { await handleRazorpayWebhook(event); }
    catch (e) { monitor.recordWebhook('razorpay', event.event, req.headers['x-razorpay-event-id'], 'failed', e.message); throw e; }
    monitor.recordWebhook('razorpay', event.event, req.headers['x-razorpay-event-id'], 'processed');
    return res.status(200).json({ received:true });
  }
  if (strpSig) {
    let event;
    try { event = PaymentService.stripe_verifyWebhook(req.body, strpSig); } catch(e) { monitor.recordWebhook('stripe', null, null, 'rejected', e.message); return res.status(400).json({ error:e.message }); }
    try { await handleStripeWebhook(event); }
    catch (e) { monitor.recordWebhook('stripe', event.type, event.id, 'failed', e.message); throw e; }
    monitor.recordWebhook('stripe', event.type, event.id, 'processed');
    return res.status(200).json({ received:true });
  }
  res.status(400).json({ error:'Unknown webhook source' });
}));

async function confirmOrderPayment(orderId, gatewayPaymentId, reference, response) {
  // Idempotent: a payment already marked completed is left alone.
  const done = await query("UPDATE payments SET paymentstatus='completed', gatewaypaymentid=?, transactionreference=?, gatewayresponse=?, paymentdate=NOW(), capturedat=NOW(), updatedat=NOW() WHERE orderid=? AND paymentstatus IN ('pending','initiated') RETURNING paymentid",
    [gatewayPaymentId, reference, JSON.stringify(response), orderId]);
  if (done.length) {
    await query("UPDATE orders SET status='confirmed', updatedat=NOW() WHERE orderid=? AND status IN ('pending','on_hold')", [orderId]);
    const amt = (await query('SELECT amount FROM payments WHERE paymentid=?', [done[0].paymentid]))[0]?.amount;
    await audit.record({ actorType: 'gateway' }, { action: 'payment.captured', entityType: 'payment', entityId: done[0].paymentid, amount: amt,
      after: { status: 'completed', orderId, gatewayPaymentId }, note: 'Confirmed by the payment gateway' });
  }
}

async function handleRazorpayWebhook(event) {
  const entity = event.payload?.payment?.entity || event.payload?.order?.entity || {};
  const orderEntity = event.payload?.order?.entity;
  switch (event.event) {
    case 'payment.authorized': {
      const oid = entity.notes?.deemonaOrderID; if (!oid) break;
      await query("UPDATE payments SET gatewaypaymentid=?, authorizedat=NOW(), paymentstatus='initiated', updatedat=NOW() WHERE gatewayorderid=? AND paymentstatus='initiated'", [entity.id, entity.order_id]);
      break;
    }
    case 'payment.captured':
    case 'order.paid': {
      const oid = entity.notes?.deemonaOrderID || orderEntity?.notes?.deemonaOrderID; if (!oid) break;
      await confirmOrderPayment(parseInt(oid, 10), entity.id, entity.id, entity);
      break;
    }
    case 'payment.failed': {
      const oid = entity.notes?.deemonaOrderID; if (!oid) break;
      await query("UPDATE payments SET paymentstatus='failed', failurecode=?, failurereason=?, gatewayresponse=?, updatedat=NOW() WHERE orderid=? AND paymentstatus IN ('pending','initiated')",
        [entity.error_code || 'UNKNOWN', entity.error_description || entity.error_reason || '', JSON.stringify(entity), parseInt(oid, 10)]);
      break;
    }
    case 'refund.created':
    case 'refund.processed':
    case 'refund.failed': {
      const refund = event.payload?.refund?.entity; if (!refund) break;
      // The gateway's own status wins; the event name is the fallback when it is missing.
      const status = refund.status || (event.event === 'refund.processed' ? 'processed' : event.event === 'refund.failed' ? 'failed' : 'pending');
      await refunds.recordGatewayEvent({ gateway: 'razorpay', gatewayRefundId: refund.id, gatewayPaymentId: refund.payment_id, amount: refund.amount / 100,
        status, ourRefundId: refund.notes?.deemonaRefundID, currency: refund.currency });
      break;
    }
    case 'payment_link.paid': {
      const pl = event.payload?.payment_link?.entity; if (!pl) break;
      const oid = pl.reference_id?.replace('order_', ''); if (!oid) break;
      await query("UPDATE paymentlinks SET status='paid', paidat=NOW() WHERE gatewaylinkid=?", [pl.id]);
      await confirmOrderPayment(parseInt(oid, 10), event.payload?.payment?.entity?.id || null, event.payload?.payment?.entity?.id || pl.id, pl);
      break;
    }
  }
}

async function handleStripeWebhook(event) {
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object; const oid = pi.metadata?.deemonaOrderID; if (!oid) break;
      await confirmOrderPayment(parseInt(oid, 10), pi.id, pi.latest_charge || pi.id, { id: pi.id, status: pi.status });
      break;
    }
    case 'payment_intent.payment_failed': {
      const pi = event.data.object; const oid = pi.metadata?.deemonaOrderID; if (!oid) break;
      const err = pi.last_payment_error;
      await query("UPDATE payments SET paymentstatus='failed', failurecode=?, failurereason=?, updatedat=NOW() WHERE orderid=? AND paymentstatus IN ('pending','initiated')",
        [err?.decline_code || err?.code || 'UNKNOWN', err?.message || 'Payment failed', parseInt(oid, 10)]);
      break;
    }
    case 'refund.created':
    case 'refund.updated': {
      const r = event.data.object; if (!r?.id || !r.payment_intent) break;
      await refunds.recordGatewayEvent({ gateway: 'stripe', gatewayRefundId: r.id, gatewayPaymentId: r.payment_intent, amount: r.amount / 100,
        status: r.status, ourRefundId: r.metadata?.deemonaRefundID, failureReason: r.failure_reason, currency: (r.currency || 'inr').toUpperCase() });
      break;
    }
    case 'charge.refunded': {
      // Older fallback: only used for payments that have no refund rows, so it never overwrites the per-refund record.
      const charge = event.data.object; const pi = charge.payment_intent; if (!pi) break;
      await query(`UPDATE payments SET paymentstatus=?, refundamount=?, refunddate=NOW(), updatedat=NOW()
                   WHERE gatewaypaymentid=? AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.paymentid = payments.paymentid)`,
        [charge.refunded ? 'refunded' : 'partially_refunded', charge.amount_refunded / 100, pi]);
      break;
    }
  }
}

// POST /api/payments/link
router.post('/link', authenticate, customerOnly, [body('orderID').isInt({min:1})], validate,
  wrap(async (req,res) => {
    const { orderID, expiryMinutes = 60 } = req.body;
    const o = await one(
      `SELECT o.orderid, o.totalamount, o.status, COALESCE(p.currency,'INR') AS currency, c.email, c.firstname, c.lastname, c.phonenumber
         FROM orders o INNER JOIN customers c ON c.customerid=o.customerid LEFT JOIN payments p ON p.orderid=o.orderid
        WHERE o.orderid=? AND o.customerid=? AND o.status IN ('pending','on_hold')`, [toInt(orderID), req.user.id]);
    if (!o) return fail(res, 'Order not found or not payable', 404);
    let link;
    try {
      link = await PaymentService.razorpay_createPaymentLink({ amount:num(o.totalamount), currency:o.currency, orderID:o.orderid,
        customer:{ name:`${o.firstname} ${o.lastname || ''}`.trim(), email:o.email, phone:o.phonenumber }, expiryMinutes });
    } catch (e) {
      if (notConfigured(e)) { console.error('[PAYMENT] gateway not configured:', e.message); return fail(res, NOT_SET_UP, 503); }
      throw e;
    }
    await query('INSERT INTO paymentlinks(orderid,customerid,gatewaylinkid,shorturl,amount,expiresat) VALUES(?,?,?,?,?,?)',
      [o.orderid, req.user.id, link.gatewayLinkID, link.shortURL, num(o.totalamount), link.expiresAt]);
    ok(res, { shortURL:link.shortURL, expiresAt:link.expiresAt });
  })
);

// GET /api/payments  (admin)
router.get('/', authenticate, adminOnly, wrap(async (req,res) => {
  const { page, limit, offset } = paginate(req.query);
  const { status, gateway, method, from, to } = req.query;
  const where = ['1=1']; const params = [];
  if (status)  { where.push('p.paymentstatus=?');  params.push(status); }
  if (gateway) { where.push('p.paymentgateway=?'); params.push(gateway); }
  if (method)  { where.push('p.paymentmethod=?');  params.push(method); }
  if (from)    { where.push('p.createdat>=?');     params.push(new Date(from)); }
  if (to)      { where.push('p.createdat<=?');     params.push(new Date(to)); }
  const countRow = await one(`SELECT COUNT(*)::int AS total FROM payments p INNER JOIN orders o ON o.orderid=p.orderid INNER JOIN customers c ON c.customerid=o.customerid WHERE ${where.join(' AND ')}`, params);
  const rows = await query(
    `SELECT p.paymentid,p.orderid,p.amount,p.currency,p.paymentmethod,p.paymentstatus,p.paymentgateway,
            p.gatewayorderid,p.gatewaypaymentid,p.transactionreference,p.paymentdate,
            p.refundamount,p.refunddate,p.failurecode,p.failurereason,p.createdat,
            CONCAT(c.firstname,' ',c.lastname) AS customername,c.email,o.status AS orderstatus
       FROM payments p INNER JOIN orders o ON o.orderid=p.orderid INNER JOIN customers c ON c.customerid=o.customerid
      WHERE ${where.join(' AND ')} ORDER BY p.createdat DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params);
  ok(res, { payments:rows, pagination:{ total:countRow.total, page, limit, pages:Math.ceil(countRow.total/limit) } });
}));

// GET /api/payments/admin/stats  (declared before '/:id' so it can never be read as an id)
router.get('/admin/stats', authenticate, adminOnly, wrap(async (req,res) => {
  const s = new Date(req.query.from || Date.now() - 30*86400000);
  const e = new Date(req.query.to   || Date.now());
  const [volume, methodBreakdown, failureReasons, refundStats] = await Promise.all([
    one(`SELECT COUNT(*)::int AS totalattempts,
                COUNT(*) FILTER (WHERE paymentstatus='completed')::int AS successful,
                COUNT(*) FILTER (WHERE paymentstatus='failed')::int AS failed,
                COALESCE(SUM(amount) FILTER (WHERE paymentstatus='completed'),0) AS totalvolume,
                COALESCE(SUM(refundamount) FILTER (WHERE paymentstatus='refunded'),0) AS totalrefunded,
                ROUND(COUNT(*) FILTER (WHERE paymentstatus='completed') * 100.0 / NULLIF(COUNT(*),0), 2) AS successrate
           FROM payments WHERE createdat BETWEEN ? AND ?`, [s, e]),
    query(`SELECT paymentmethod, COUNT(*)::int AS attempts, COUNT(*) FILTER (WHERE paymentstatus='completed')::int AS successful,
                  COALESCE(SUM(amount) FILTER (WHERE paymentstatus='completed'),0) AS volume
             FROM payments WHERE createdat BETWEEN ? AND ? GROUP BY paymentmethod ORDER BY volume DESC`, [s, e]),
    query(`SELECT failurecode, failurereason, COUNT(*)::int AS occurrences FROM payments
            WHERE paymentstatus='failed' AND failurecode IS NOT NULL AND createdat BETWEEN ? AND ?
            GROUP BY failurecode, failurereason ORDER BY occurrences DESC LIMIT 10`, [s, e]),
    one(`SELECT COUNT(*) FILTER (WHERE refundamount IS NOT NULL)::int AS refundcount, COALESCE(SUM(refundamount),0) AS refundvolume
           FROM payments WHERE createdat BETWEEN ? AND ?`, [s, e]),
  ]);
  ok(res, { period:{ from:s, to:e }, volume, methodBreakdown, failureReasons, refundStats });
}));

// GET /api/payments/:id
router.get('/:id', authenticate, [param('id').isInt()], validate, wrap(async (req,res) => {
  const p = await one(
    `SELECT p.*, o.status AS orderstatus, o.customerid, CONCAT(c.firstname,' ',c.lastname) AS customername
       FROM payments p INNER JOIN orders o ON o.orderid=p.orderid INNER JOIN customers c ON c.customerid=o.customerid
      WHERE p.paymentid=?`, [toInt(req.params.id)]);
  if (!p) return fail(res, 'Payment not found', 404);
  if (req.user.role === 'customer' && p.customerid !== req.user.id) return fail(res, 'Access denied', 403);
  const attempts = await query('SELECT attemptedat,status,failurecode,failurereason FROM paymentattempts WHERE paymentid=? ORDER BY attemptedat DESC', [toInt(req.params.id)]);
  ok(res, { ...p, attempts });
}));

// POST /api/payments/:id/refund  (finance admin: refunds through the gateway when the payment was online).
// Safe to repeat: send the same idempotencyKey and a second click returns the first refund instead of paying twice.
router.post('/:id/refund', authenticate, financeAdmin,
  [param('id').isInt(), body('amount').optional().isFloat({min:0.01}),
   body('reason').optional().isIn(['customer_request','duplicate','fraudulent','order_cancellation']),
   body('speed').optional().isIn(['normal','optimum']), body('idempotencyKey').optional().isString().isLength({min:8,max:100})], validate,
  wrap(async (req,res) => {
    const { amount, reason = 'customer_request', speed = 'normal', idempotencyKey } = req.body;
    const pay = await one('SELECT * FROM payments WHERE paymentid=?', [toInt(req.params.id)]);
    if (!pay) return fail(res, 'Payment not found', 404);
    const refundAmt = amount ? num(amount) : num(pay.amount) - num(pay.refundamount);
    let out;
    try {
      out = await refunds.issue({ paymentId: pay.paymentid, amount: refundAmt, reason, speed, who: req, idempotencyKey: idempotencyKey ? `admin-${idempotencyKey}` : null, note: req.body.note || null });
    } catch (e) {
      if (e instanceof refunds.RefundError) return res.status(e.status).json({ success: false, error: e.message, ...(e.unconfirmed && { unconfirmed: true, refundId: e.refundId }) });
      throw e;
    }
    const t = out.totals, isPartial = t.total < t.paid - 0.005;
    const refundRef = out.refund.gatewayrefundid || `MANUAL-${out.refund.refundid}`;
    if (!out.reused) await audit.record(req, { action: isPartial ? 'payment.refund_partial' : 'payment.refund', entityType: 'payment', entityId: pay.paymentid, amount: refundAmt,
      before: { status: pay.paymentstatus, paid: num(pay.amount) }, after: { status: t.status, refundReference: refundRef, gateway: out.refund.gateway, orderId: pay.orderid, refundId: out.refund.refundid }, note: reason });
    ok(res, { refundReference: refundRef, refundId: out.refund.refundid, status: out.refund.status, amount: num(out.refund.amount), isPartial, reused: out.reused,
      estimatedDays: speed === 'optimum' ? 1 : 5, message: out.reused ? 'This refund was already requested; nothing was sent again.' : `Refund of ₹${num(out.refund.amount)} initiated.` });
  })
);

// PATCH /api/payments/:id/status  (admin)
router.patch('/:id/status', authenticate, adminOnly,
  [param('id').isInt(), body('status').isIn(['pending','initiated','completed','failed','refunded','partially_refunded','cancelled'])], validate,
  wrap(async (req,res) => {
    const { status, transactionReference, gatewayResponse } = req.body;
    const prev = await one('SELECT paymentstatus, amount, orderid FROM payments WHERE paymentid=?', [toInt(req.params.id)]);
    const upd = await query(
      `UPDATE payments SET paymentstatus=?, transactionreference=COALESCE(?,transactionreference), gatewayresponse=COALESCE(?,gatewayresponse),
              paymentdate=CASE WHEN ?='completed' THEN NOW() ELSE paymentdate END, updatedat=NOW() WHERE paymentid=? RETURNING orderid`,
      [status, transactionReference || null, gatewayResponse ? JSON.stringify(gatewayResponse) : null, status, toInt(req.params.id)]);
    if (!upd.length) return fail(res, 'Payment not found', 404);
    await audit.record(req, { action: 'payment.status_change', entityType: 'payment', entityId: toInt(req.params.id), amount: prev?.amount,
      before: { status: prev?.paymentstatus }, after: { status, transactionReference: transactionReference || undefined, orderId: upd[0].orderid } });
    if (status === 'completed') await query("UPDATE orders SET status='confirmed', updatedat=NOW() WHERE orderid=? AND status='pending'", [upd[0].orderid]);
    ok(res, { message:`Payment status updated to '${status}'` });
  })
);

// GET /api/payments/:id/attempts  (admin)
router.get('/:id/attempts', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) =>
    ok(res, await query('SELECT attemptid,gatewayorderid,gatewaypaymentid,paymentmethod,status,amount,currency,failurecode,failurereason,ipaddress,attemptedat FROM paymentattempts WHERE paymentid=? ORDER BY attemptedat DESC', [toInt(req.params.id)])))
);

module.exports = router;
module.exports.handleRazorpayWebhook = handleRazorpayWebhook;
module.exports.handleStripeWebhook   = handleStripeWebhook;
