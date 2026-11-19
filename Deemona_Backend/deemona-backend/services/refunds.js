// services/refunds.js — the only place a customer refund is created or its status changed.
//
// Why one place: a refund is money leaving the business, so it must never happen twice, never exceed what the customer
// paid, and never disappear. The rules enforced here:
//   1. The payment row is locked while the new refund is checked and written, so two clicks cannot both pass the
//      "how much is left" check.
//   2. The refund is written down as 'requested' BEFORE the gateway is called. If the response is lost, the row is
//      still there and the reconciliation page can find it.
//   3. A request with the same idempotency key returns the existing refund instead of paying again.
//   4. A gateway answer of "no" marks the row 'failed' (frees the amount). A timeout or server error is NOT a "no":
//      the row stays 'requested' and must be checked with the gateway before anyone tries again.
//   5. The payment's refunded total and status are always recomputed from the refund rows, never overwritten.
'use strict';
const pool = require('../config/db');
const PaymentService = require('./payment');
const audit = require('./audit');

const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const COUNTED = ['requested', 'processing', 'processed', 'manual'];       // statuses that use up part of the payment
const PENDING = ['requested', 'processing'];                               // not finished at the gateway yet
const UNCONFIRMED_AFTER_MIN = 15;                                          // a 'requested' row this old is checked at the gateway

class RefundError extends Error {
  constructor(message, status = 400, extra = {}) { super(message); this.status = status; Object.assign(this, extra); }
}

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
const { query: q } = require('./sql');                                     // plain, outside a transaction

const notConfigured = e => /missing in \.env|not installed/i.test(e?.message || '');
const gatewayMessage = e => e?.error?.description || e?.error?.message || e?.raw?.message || e?.message || 'Unknown gateway error';
// A 4xx from the gateway is a definite refusal. A timeout, network error or 5xx could still have gone through.
const isDefiniteRefusal = e => notConfigured(e) || (Number(e?.statusCode) >= 400 && Number(e?.statusCode) < 500 && ![408, 429].includes(Number(e?.statusCode)));

const STRIPE_REASON = { duplicate: 'duplicate', fraudulent: 'fraudulent' };       // anything else is "requested_by_customer"
const GATEWAY_STATUS = {
  razorpay: { processed: 'processed', failed: 'failed', pending: 'processing', created: 'processing' },
  stripe:   { succeeded: 'processed', failed: 'failed', canceled: 'failed', pending: 'processing', requires_action: 'processing' },
};
const mapStatus = (gateway, s) => GATEWAY_STATUS[gateway]?.[s] || 'processing';

// Recompute what has been refunded on a payment from its refund rows, and set the payment's status to match.
async function syncPayment(run, paymentId) {
  const [p] = await run('SELECT paymentid, orderid, amount, paymentstatus FROM payments WHERE paymentid=$1', [paymentId]);
  if (!p) return null;
  const [t] = await run(`SELECT COALESCE(SUM(amount),0) AS total,
        COUNT(*) FILTER (WHERE status = ANY($2))::int AS pending,
        (SELECT COALESCE(gatewayrefundid, 'MANUAL-' || refundid) FROM refunds r2 WHERE r2.paymentid=$1 AND r2.status = ANY($3) ORDER BY refundid DESC LIMIT 1) AS lastref
      FROM refunds WHERE paymentid=$1 AND status = ANY($3)`, [paymentId, PENDING, COUNTED]);
  const total = num(t.total), paid = num(p.amount);
  let status = p.paymentstatus;
  if (['completed', 'partially_refunded', 'refunded'].includes(status)) status = total >= paid - 0.005 ? 'refunded' : total > 0 ? 'partially_refunded' : 'completed';
  await run(`UPDATE payments SET refundamount=$2::numeric, paymentstatus=$3, refundreference=$4, refunddate=CASE WHEN $2::numeric > 0 THEN NOW() ELSE NULL END, updatedat=NOW() WHERE paymentid=$1`,
    [paymentId, total > 0 ? total : null, status, t.lastref || null]);
  await run('UPDATE orders SET refundstatus=$2, updatedat=NOW() WHERE orderid=$1', [p.orderid, total <= 0 ? null : t.pending > 0 ? 'processing' : 'completed']);
  return { total, paid, status, pending: t.pending };
}

// Issue a refund. Throws RefundError. Returns { refund, reused, totals }.
//   who: the Express request of the admin (or { actorType, ... } for the system).
async function issue({ paymentId, amount, reason = 'customer_request', speed = 'normal', returnId = null, source = 'admin', idempotencyKey = null, who, note = null }) {
  amount = num(amount);
  if (!(amount > 0)) throw new RefundError('Refund amount must be more than zero', 422);
  const actorId = who?.user?.id ?? null;

  // 1. Check and write the intent down, with the payment row locked.
  const prep = await tx(async run => {
    const [p] = await run('SELECT * FROM payments WHERE paymentid=$1 FOR UPDATE', [paymentId]);
    if (!p) throw new RefundError('Payment not found', 404);
    if (!['completed', 'partially_refunded'].includes(p.paymentstatus)) throw new RefundError(`Cannot refund: payment status is '${p.paymentstatus}'`, 409);
    if (idempotencyKey) {
      const [ex] = await run("SELECT * FROM refunds WHERE idempotencykey=$1 AND status<>'failed'", [idempotencyKey]);
      if (ex) return { refund: ex, reused: true, payment: p };
    } else {
      const [dup] = await run(`SELECT refundid FROM refunds WHERE paymentid=$1 AND amount=$2 AND status<>'failed' AND requestedat > NOW() - INTERVAL '60 seconds'`, [paymentId, amount]);
      if (dup) throw new RefundError('An identical refund was requested a few seconds ago. Check the refund list before sending it again.', 409);
    }
    const [{ used }] = await run('SELECT COALESCE(SUM(amount),0) AS used FROM refunds WHERE paymentid=$1 AND status = ANY($2)', [paymentId, COUNTED]);
    const paid = num(p.amount), left = num(paid - num(used));
    if (amount > left + 0.001) throw new RefundError(`Refund of ₹${amount} is more than what is left to refund on this payment (₹${left < 0 ? 0 : left})`, 409, { left });

    const online = ['razorpay', 'stripe'].includes(p.paymentgateway) && !!p.gatewaypaymentid;
    const gateway = online ? p.paymentgateway : 'manual';
    const [r] = await run(`INSERT INTO refunds(paymentid, orderid, returnid, gateway, amount, currency, reason, speed, status, source, idempotencykey, requestedby, note${gateway === 'manual' ? ', processedat' : ''})
                           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13${gateway === 'manual' ? ',NOW()' : ''}) RETURNING *`,
      [paymentId, p.orderid, returnId, gateway, amount, p.currency || 'INR', reason, speed, gateway === 'manual' ? 'manual' : 'requested',
       returnId ? 'return' : source, idempotencyKey, actorId, note]);
    await audit.record(who, { run, action: 'refund.requested', entityType: 'refund', entityId: r.refundid, amount,
      after: { paymentId, orderId: p.orderid, returnId, gateway, status: r.status, reason }, note });
    // The amount is reserved from this moment, so the payment's total and status reflect it straight away.
    const totals = await syncPayment(run, paymentId);
    if (gateway === 'manual') return { refund: r, payment: p, done: true, totals };
    return { refund: r, payment: p, gateway };
  });
  if (prep.reused) {
    const totals = await tx(run => syncPayment(run, paymentId));
    return { refund: prep.refund, reused: true, totals };
  }
  if (prep.done) return { refund: prep.refund, reused: false, totals: prep.totals };

  // 2. Call the gateway (outside any transaction: it is a network call).
  const { refund: r, payment: p, gateway } = prep;
  let g;
  try {
    if (gateway === 'razorpay') {
      g = await PaymentService.razorpay_refund(p.gatewaypaymentid, amount, {
        reason, speed, receipt: `rf_${r.refundid}`, notes: { deemonaRefundID: String(r.refundid), ...(returnId && { returnID: String(returnId) }) } });
    } else {
      g = await PaymentService.stripe_refund(p.gatewaypaymentid, amount, {
        reason: STRIPE_REASON[reason] || 'requested_by_customer', metadata: { deemonaRefundID: String(r.refundid) }, idempotencyKey: `deemona-refund-${r.refundid}` });
    }
  } catch (e) {
    const msg = gatewayMessage(e);
    if (isDefiniteRefusal(e)) {
      await tx(async run => {
        await run("UPDATE refunds SET status='failed', failurereason=$2, updatedat=NOW() WHERE refundid=$1", [r.refundid, msg.slice(0, 500)]);
        await syncPayment(run, paymentId);
        await audit.record(who, { run, action: 'refund.failed', entityType: 'refund', entityId: r.refundid, amount, note: msg.slice(0, 300) });
      });
      if (notConfigured(e)) throw new RefundError('The payment gateway is not set up, so this refund cannot be sent through it.', 503, { refundId: r.refundid });
      throw new RefundError(`The gateway refused the refund: ${msg}`, 422, { refundId: r.refundid });
    }
    await q("UPDATE refunds SET failurereason=$2, updatedat=NOW() WHERE refundid=$1", [r.refundid, ('Not confirmed: ' + msg).slice(0, 500)]);
    await audit.record(who, { action: 'refund.unconfirmed', entityType: 'refund', entityId: r.refundid, amount, note: msg.slice(0, 300) });
    throw new RefundError('The gateway did not confirm this refund (it may or may not have gone through). Do not send it again. Open Reconciliation → Refunds and press Check with gateway.', 502, { refundId: r.refundid, unconfirmed: true });
  }

  // 3. Record what the gateway said.
  const status = mapStatus(gateway, g?.status);
  const out = await tx(async run => {
    const [row] = await run(`UPDATE refunds SET status=$2::varchar, gatewayrefundid=$3, gatewaystatus=$4, sentat=NOW(), failurereason=NULL,
                               processedat=CASE WHEN $2::varchar='processed' THEN NOW() END, updatedat=NOW() WHERE refundid=$1 RETURNING *`,
      [r.refundid, status, g?.id || null, g?.status || null]);
    const totals = await syncPayment(run, paymentId);
    await audit.record(who, { run, action: 'refund.sent', entityType: 'refund', entityId: r.refundid, amount,
      after: { gateway, gatewayRefundId: g?.id, status, paymentStatus: totals?.status } });
    return { refund: row, totals };
  });
  return { ...out, reused: false };
}

// After an order is cancelled BEFORE it shipped, send the customer's money back if they already paid online.
// Never throws: the cancellation has already happened and must stand; the caller reports what happened to the refund.
// Returns { status: 'none'|'started'|'failed', amount?, refundId?, reason? }.
//   'none'    nothing to refund (cash on delivery, unpaid, not paid through a gateway, or already fully refunded)
//   'started' the gateway accepted it (or it is already in flight); the customer sees it in 5 to 7 working days
//   'failed'  we could not send it; the failure is saved and shows on the Monitor and Reconcile pages
// Safe to call twice: the idempotency key is per order, so a repeat reuses the same refund and never pays twice.
async function refundCancelledOrder(orderId, by = {}) {
  try {
    const [p] = await q(
      `SELECT paymentid, amount, paymentgateway, gatewaypaymentid FROM payments
        WHERE orderid=$1 AND paymentstatus IN ('completed','partially_refunded') AND LOWER(COALESCE(paymentmethod,'')) <> 'cod'
        ORDER BY paymentid DESC LIMIT 1`, [orderId]);
    if (!p || !['razorpay', 'stripe'].includes(p.paymentgateway) || !p.gatewaypaymentid) return { status: 'none' };
    const [{ used }] = await q('SELECT COALESCE(SUM(amount),0) AS used FROM refunds WHERE paymentid=$1 AND status = ANY($2)', [p.paymentid, COUNTED]);
    const left = num(num(p.amount) - num(used));
    if (!(left > 0)) return { status: 'none' };
    const who = { actorType: by.actorType || 'system', actorId: by.actorId ?? null };
    const out = await issue({ paymentId: p.paymentid, amount: left, reason: 'customer_request', source: 'admin', idempotencyKey: `cancel-${orderId}`, who,
      note: `Order #${orderId} cancelled before shipping${by.label ? ` (${by.label})` : ''}` });
    return { status: 'started', amount: left, refundId: out.refund?.refundid, gatewayStatus: out.refund?.status };
  } catch (e) {
    console.error('[REFUND] automatic refund for cancelled order', orderId, 'failed:', e.message);
    if (e.unconfirmed) return { status: 'started', unconfirmed: true, refundId: e.refundId, reason: String(e.message).slice(0, 300) };   // may or may not have gone through; shows as an alarm
    return { status: 'failed', reason: String(e.message).slice(0, 300) };
  }
}

// Apply a status reported by the gateway (webhook or sync) to a refund row.
async function applyGatewayStatus(run, row, { gatewayRefundId, status, failureReason }, who) {
  const next = mapStatus(row.gateway, status);
  if (row.status === next && row.gatewayrefundid === gatewayRefundId) return { changed: false, refund: row };
  // never move a finished refund back to an earlier state because of a late or repeated event
  if (row.status === 'processed' && next !== 'processed') return { changed: false, refund: row };
  const [r] = await run(`UPDATE refunds SET status=$2::varchar, gatewayrefundid=COALESCE(gatewayrefundid,$3), gatewaystatus=$4,
                           failurereason=CASE WHEN $2::varchar='failed' THEN $5::text ELSE NULL END,
                           processedat=CASE WHEN $2::varchar='processed' THEN COALESCE(processedat, NOW()) ELSE processedat END, updatedat=NOW()
                          WHERE refundid=$1 RETURNING *`, [row.refundid, next, gatewayRefundId || null, status || null, (failureReason || 'Failed at the gateway').slice(0, 500)]);
  await syncPayment(run, row.paymentid);
  await audit.record(who, { run, action: next === 'processed' ? 'refund.processed' : next === 'failed' ? 'refund.failed' : 'refund.updated', entityType: 'refund', entityId: row.refundid,
    amount: row.amount, before: { status: row.status }, after: { status: next, gatewayStatus: status }, note: next === 'failed' ? failureReason || null : null });
  return { changed: true, refund: r };
}

// A refund event from a gateway webhook. Matches our row (by gateway id, or by the id we put in the refund's notes);
// a refund we never created (made from the gateway dashboard) is recorded as source 'gateway' so it shows up in reconciliation.
async function recordGatewayEvent({ gateway, gatewayRefundId, gatewayPaymentId, amount, status, ourRefundId, failureReason, currency }) {
  const who = { actorType: 'gateway' };
  return tx(async run => {
    let [row] = await run('SELECT * FROM refunds WHERE gatewayrefundid=$1 FOR UPDATE', [gatewayRefundId]);
    if (!row && ourRefundId && /^\d+$/.test(String(ourRefundId))) [row] = await run('SELECT * FROM refunds WHERE refundid=$1 AND gateway=$2 FOR UPDATE', [parseInt(ourRefundId, 10), gateway]);
    if (row) return applyGatewayStatus(run, row, { gatewayRefundId, status, failureReason }, who);
    const [p] = await run('SELECT paymentid, orderid, currency FROM payments WHERE gatewaypaymentid=$1 FOR UPDATE', [gatewayPaymentId]);
    if (!p) return { changed: false, unknown: true };
    const next = mapStatus(gateway, status);
    const [r] = await run(`INSERT INTO refunds(paymentid, orderid, gateway, amount, currency, reason, status, source, gatewayrefundid, gatewaystatus, failurereason, processedat, note)
                           VALUES($1,$2,$3,$4,$5,'gateway_dashboard',$6::varchar,'gateway',$7,$8,$9,CASE WHEN $6::varchar='processed' THEN NOW() END,'Refund made outside this system (for example from the gateway dashboard)') RETURNING *`,
      [p.paymentid, p.orderid, gateway, amount, currency || p.currency || 'INR', next, gatewayRefundId, status || null, next === 'failed' ? (failureReason || 'Failed at the gateway') : null]);
    await syncPayment(run, p.paymentid);
    await audit.record(who, { run, action: 'refund.external', entityType: 'refund', entityId: r.refundid, amount,
      after: { gateway, gatewayRefundId, status: next, paymentId: p.paymentid, orderId: p.orderid }, note: 'Refund not created by this system' });
    return { changed: true, refund: r, external: true };
  });
}

// Ask the gateway what happened to one refund that is not finished, and update it.
async function syncOne(refundId, who) {
  const [row] = await q('SELECT * FROM refunds WHERE refundid=$1', [refundId]);
  if (!row) throw new RefundError('Refund not found', 404);
  if (!PENDING.includes(row.status)) return { refundId, result: 'already_final', status: row.status };
  if (!['razorpay', 'stripe'].includes(row.gateway)) return { refundId, result: 'not_online', status: row.status };
  const [p] = await q('SELECT gatewaypaymentid FROM payments WHERE paymentid=$1', [row.paymentid]);
  let g = null;
  try {
    if (row.gatewayrefundid) {
      g = row.gateway === 'razorpay' ? await PaymentService.razorpay_fetchRefund(p.gatewaypaymentid, row.gatewayrefundid) : await PaymentService.stripe_fetchRefund(row.gatewayrefundid);
    } else {
      const list = row.gateway === 'razorpay' ? await PaymentService.razorpay_listRefunds(p.gatewaypaymentid) : await PaymentService.stripe_listRefunds(p.gatewaypaymentid);
      g = (list || []).find(x => String((x.notes || x.metadata || {}).deemonaRefundID) === String(row.refundid)) || null;
    }
  } catch (e) {
    if (notConfigured(e)) throw new RefundError('The payment gateway is not set up, so it cannot be checked.', 503);
    throw new RefundError(`Could not reach the gateway: ${gatewayMessage(e)}`, 502);
  }
  if (!g) {
    const ageMin = (Date.now() - new Date(row.requestedat).getTime()) / 60000;
    if (ageMin < UNCONFIRMED_AFTER_MIN) return { refundId, result: 'too_early', status: row.status, message: `Wait ${Math.ceil(UNCONFIRMED_AFTER_MIN - ageMin)} more minute(s), then check again.` };
    await tx(async run => {
      await run("UPDATE refunds SET status='failed', failurereason='Not found at the gateway, so it was never sent', updatedat=NOW() WHERE refundid=$1", [refundId]);
      await syncPayment(run, row.paymentid);
      await audit.record(who, { run, action: 'refund.failed', entityType: 'refund', entityId: refundId, amount: row.amount, note: 'Checked with the gateway: no such refund' });
    });
    return { refundId, result: 'marked_failed', status: 'failed' };
  }
  const out = await tx(async run => {
    const [fresh] = await run('SELECT * FROM refunds WHERE refundid=$1 FOR UPDATE', [refundId]);
    return applyGatewayStatus(run, fresh, { gatewayRefundId: g.id, status: g.status, failureReason: g.error_description || g.failure_reason }, who);
  });
  return { refundId, result: out.changed ? 'updated' : 'unchanged', status: out.refund.status };
}

module.exports = { issue, refundCancelledOrder, syncOne, recordGatewayEvent, syncPayment, applyGatewayStatus, RefundError, COUNTED, PENDING, UNCONFIRMED_AFTER_MIN, mapStatus };
