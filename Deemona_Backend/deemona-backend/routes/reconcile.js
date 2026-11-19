// routes/reconcile.js — reconciliation reports (mounted at /api/admin/reconciliation). Read-only except "check with gateway".
//
//   GET  /refunds           refunds that need a human: not confirmed, stuck, failed, made outside the system, or not matching their return/payment
//   POST /refunds/:id/sync  ask the gateway what happened to one refund and update it
//   POST /refunds/sync      the same for every unfinished refund (up to 50)
//   GET  /orders            money exceptions across orders, online payments, refunds, COD and seller earnings
//
// Every list is an EXCEPTION list: a row here means the books and reality may disagree. Nothing in it is changed by
// opening the page.
'use strict';
const router = require('express').Router();
const { param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, limiters } = require('../middleware');
const refunds = require('../services/refunds');

const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);
const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const days = (name, def) => Math.max(1, parseInt(process.env[name] || String(def), 10) || def);
const LIMIT = 100;

// Wrap a list query so the response carries the true count and total even when only the first rows are returned.
async function bucket(label, whereFrom, params, columns, orderBy, amountExpr = 'amount') {
  const [t] = await query(`SELECT COUNT(*)::int AS n, COALESCE(SUM(${amountExpr}),0) AS total ${whereFrom}`, params);
  const rows = t.n ? await query(`SELECT ${columns} ${whereFrom} ORDER BY ${orderBy} LIMIT ${LIMIT}`, params) : [];
  return { key: label, count: t.n, amount: num(t.total), rows, truncated: t.n > rows.length };
}

// ── REFUNDS ─────────────────────────────────────────────────────────────────
router.get('/refunds', authenticate, financeAdmin, wrap(async (req, res) => {
  const stuckDays = days('REFUND_STUCK_DAYS', 7);
  const unconfirmedMin = refunds.UNCONFIRMED_AFTER_MIN;

  const [s] = await query(`SELECT
      COUNT(*) FILTER (WHERE status='processed')::int AS processed_n,  COALESCE(SUM(amount) FILTER (WHERE status='processed'),0) AS processed_amt,
      COUNT(*) FILTER (WHERE status IN ('requested','processing'))::int AS pending_n, COALESCE(SUM(amount) FILTER (WHERE status IN ('requested','processing')),0) AS pending_amt,
      COUNT(*) FILTER (WHERE status='manual')::int AS manual_n,        COALESCE(SUM(amount) FILTER (WHERE status='manual'),0) AS manual_amt,
      COUNT(*) FILTER (WHERE status='failed')::int AS failed_n,        COALESCE(SUM(amount) FILTER (WHERE status='failed'),0) AS failed_amt
    FROM refunds`);

  const base = `FROM refunds r JOIN payments p ON p.paymentid=r.paymentid`;
  const cols = `r.refundid, r.orderid, r.returnid, r.paymentid, r.gateway, r.amount, r.status, r.source, r.gatewayrefundid, r.failurereason, r.requestedat, r.updatedat`;
  const buckets = await Promise.all([
    bucket('unconfirmed', `${base} WHERE r.status='requested' AND r.gateway<>'manual' AND r.requestedat < NOW() - make_interval(mins => $1)`, [unconfirmedMin], cols, 'r.requestedat', 'r.amount'),
    bucket('stuck', `${base} WHERE r.status='processing' AND r.updatedat < NOW() - make_interval(days => $1)`, [stuckDays], cols, 'r.updatedat', 'r.amount'),
    bucket('failed_recent', `${base} WHERE r.status='failed' AND r.updatedat > NOW() - INTERVAL '30 days'`, [], cols, 'r.updatedat DESC', 'r.amount'),
    bucket('external', `${base} WHERE r.source='gateway' AND r.status<>'failed'`, [], cols, 'r.requestedat DESC', 'r.amount'),
    // A return was marked refunded by hand on an order that was paid online: the money may have gone out outside the gateway
    bucket('manual_on_online_payment',
      `FROM return_requests rr JOIN payments p ON p.orderid=rr.orderid AND p.paymentgateway IN ('razorpay','stripe') AND p.paymentstatus IN ('completed','partially_refunded','refunded')
        WHERE rr.status='refunded' AND COALESCE(rr.refundamount,0) > 0 AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.returnid=rr.returnid AND r.status<>'failed')`, [],
      `rr.returnid, rr.orderid, p.paymentid, rr.refundamount AS amount, rr.refundreference, rr.refundedat`, 'rr.refundedat DESC', 'rr.refundamount'),
    // Refund rows add up to more than the customer paid (should never happen)
    bucket('over_refunded',
      `FROM (SELECT p.paymentid, p.orderid, p.amount AS paid, COALESCE(SUM(r.amount),0) AS refunded FROM payments p JOIN refunds r ON r.paymentid=p.paymentid AND r.status IN ('requested','processing','processed','manual')
              GROUP BY p.paymentid, p.orderid, p.amount HAVING COALESCE(SUM(r.amount),0) > p.amount + 0.005) x`, [],
      `x.paymentid, x.orderid, x.paid, x.refunded, (x.refunded - x.paid) AS amount`, 'x.paymentid', '(x.refunded - x.paid)'),
    // The payment's own refunded total disagrees with the refund rows
    bucket('total_mismatch',
      `FROM (SELECT p.paymentid, p.orderid, COALESCE(p.refundamount,0) AS recorded, COALESCE(SUM(r.amount) FILTER (WHERE r.status IN ('requested','processing','processed','manual')),0) AS actual
              FROM payments p LEFT JOIN refunds r ON r.paymentid=p.paymentid GROUP BY p.paymentid, p.orderid, p.refundamount
              HAVING ABS(COALESCE(p.refundamount,0) - COALESCE(SUM(r.amount) FILTER (WHERE r.status IN ('requested','processing','processed','manual')),0)) > 0.005) x`, [],
      `x.paymentid, x.orderid, x.recorded, x.actual, ABS(x.recorded - x.actual) AS amount`, 'x.paymentid', 'ABS(x.recorded - x.actual)'),
  ]);
  const needsAttention = buckets.reduce((n, b) => n + b.count, 0);
  ok(res, {
    summary: {
      processed: { count: s.processed_n, amount: num(s.processed_amt) }, pending: { count: s.pending_n, amount: num(s.pending_amt) },
      manual: { count: s.manual_n, amount: num(s.manual_amt) }, failed: { count: s.failed_n, amount: num(s.failed_amt) },
    },
    settings: { stuckDays, unconfirmedMinutes: unconfirmedMin },
    needsAttention,
    sections: buckets,
  });
}));

router.post('/refunds/:id/sync', limiters.write, authenticate, financeAdmin, [param('id').isInt()], validate, wrap(async (req, res) => {
  try { ok(res, await refunds.syncOne(parseInt(req.params.id, 10), req)); }
  catch (e) { if (e instanceof refunds.RefundError) return fail(res, e.message, e.status); throw e; }
}));

router.post('/refunds/sync', limiters.write, authenticate, financeAdmin, wrap(async (req, res) => {
  const rows = await query(`SELECT refundid FROM refunds WHERE status IN ('requested','processing') AND gateway IN ('razorpay','stripe') ORDER BY requestedat LIMIT 50`);
  const results = [];
  for (const r of rows) {
    try { results.push(await refunds.syncOne(r.refundid, req)); }
    catch (e) { results.push({ refundId: r.refundid, result: 'error', message: e.message }); if (e.status === 503) break; }   // gateway not set up: no point trying the rest
  }
  const tally = results.reduce((a, r) => { a[r.result] = (a[r.result] || 0) + 1; return a; }, {});
  ok(res, { checked: results.length, tally, results });
}));

// ── ORDERS → PAYMENTS → PAYOUTS ─────────────────────────────────────────────
router.get('/orders', authenticate, financeAdmin,
  [q('days').optional().isInt({ min: 1, max: 730 })], validate,
  wrap(async (req, res) => {
    const window = parseInt(req.query.days || '90', 10);
    const codDays = days('COD_UNCONFIRMED_DAYS', 3), remitDays = days('COD_REMIT_OVERDUE_DAYS', 10), accrueDays = days('SELLER_ACCRUE_OVERDUE_DAYS', 14);
    const inWindow = 'o.orderdate > NOW() - make_interval(days => $1)';
    const counted = `('requested','processing','processed','manual')`;

    // One picture of where the money is for the orders in the window.
    const [m] = await query(`
      SELECT COUNT(*) FILTER (WHERE o.status NOT IN ('cancelled'))::int AS orders_n,
             COALESCE(SUM(o.totalamount) FILTER (WHERE o.status NOT IN ('cancelled')),0) AS orders_value,
             COALESCE(SUM(p.amount) FILTER (WHERE p.paymentstatus IN ('completed','partially_refunded','refunded') AND LOWER(COALESCE(o.paymentmethod,'')) <> 'cod'),0) AS online_received,
             COALESCE((SELECT SUM(r.amount) FROM refunds r JOIN orders o2 ON o2.orderid=r.orderid WHERE r.status IN ${counted} AND o2.orderdate > NOW() - make_interval(days => $1)),0) AS refunded,
             COALESCE((SELECT SUM(c.collectedamount) FROM cod_collections c JOIN orders o3 ON o3.orderid=c.orderid WHERE c.status IN ('collected','remitted','disputed') AND o3.orderdate > NOW() - make_interval(days => $1)),0) AS cod_collected,
             COALESCE((SELECT SUM(c.collectedamount) FROM cod_collections c JOIN orders o3 ON o3.orderid=c.orderid WHERE c.status='remitted' AND o3.orderdate > NOW() - make_interval(days => $1)),0) AS cod_remitted
        FROM orders o LEFT JOIN payments p ON p.orderid=o.orderid
       WHERE ${inWindow}`, [window]);

    const buckets = await Promise.all([
      // A customer paid online, the order was cancelled, and the money has not been sent back
      bucket('paid_cancelled_no_refund',
        `FROM (SELECT o.orderid, o.status, p.paymentid, p.amount AS paid, COALESCE((SELECT SUM(r.amount) FROM refunds r WHERE r.paymentid=p.paymentid AND r.status IN ${counted}),0) AS refunded, o.orderdate
                 FROM orders o JOIN payments p ON p.orderid=o.orderid AND p.paymentstatus IN ('completed','partially_refunded') AND LOWER(COALESCE(o.paymentmethod,'')) <> 'cod'
                WHERE o.status='cancelled' AND ${inWindow}) x WHERE x.paid - x.refunded > 0.005`, [window],
        `x.orderid, x.paymentid, x.paid, x.refunded, (x.paid - x.refunded) AS amount, x.orderdate`, 'x.orderdate DESC', '(x.paid - x.refunded)'),
      // An online order has been shipped or delivered but the payment never completed
      bucket('shipped_not_paid',
        `FROM orders o LEFT JOIN payments p ON p.orderid=o.orderid
          WHERE LOWER(COALESCE(o.paymentmethod,'')) NOT IN ('cod','') AND o.status IN ('shipped','delivered')
            AND COALESCE(p.paymentstatus,'none') NOT IN ('completed','partially_refunded','refunded') AND ${inWindow}`, [window],
        `o.orderid, o.status, o.paymentmethod, COALESCE(p.paymentstatus,'none') AS paymentstatus, o.totalamount AS amount, o.orderdate`, 'o.orderdate DESC', 'o.totalamount'),
      // The amount paid is not the order total
      bucket('amount_mismatch',
        `FROM orders o JOIN payments p ON p.orderid=o.orderid
          WHERE p.paymentstatus IN ('completed','partially_refunded','refunded') AND LOWER(COALESCE(o.paymentmethod,'')) <> 'cod'
            AND ABS(p.amount - o.totalamount) > 0.01 AND ${inWindow}`, [window],
        `o.orderid, p.paymentid, o.totalamount AS ordertotal, p.amount AS paid, ABS(p.amount - o.totalamount) AS amount, o.orderdate`, 'o.orderdate DESC', 'ABS(p.amount - o.totalamount)'),
      // COD delivered but nobody has confirmed the cash
      bucket('cod_cash_unconfirmed',
        `FROM orders o LEFT JOIN cod_collections c ON c.orderid=o.orderid LEFT JOIN shipping s ON s.orderid=o.orderid
          WHERE LOWER(COALESCE(o.paymentmethod,''))='cod' AND o.status='delivered' AND c.orderid IS NULL
            AND COALESCE(s.actualdeliverydate::timestamp, o.updatedat) < NOW() - make_interval(days => $2) AND ${inWindow}`, [window, codDays],
        `o.orderid, o.totalamount AS amount, COALESCE(s.actualdeliverydate::timestamp, o.updatedat) AS deliveredon, s.carrier`, 'deliveredon', 'o.totalamount'),
      // Courier collected the cash but has not paid it over
      bucket('cod_not_remitted',
        `FROM cod_collections c JOIN orders o ON o.orderid=c.orderid
          WHERE c.status='collected' AND COALESCE(c.collectedon::timestamp, c.createdat) < NOW() - make_interval(days => $2) AND ${inWindow}`, [window, remitDays],
        `c.orderid, c.carrier, c.collectedamount AS amount, c.collectedon`, 'c.collectedon', 'c.collectedamount'),
      // Courier payout does not match and is still open
      bucket('cod_disputed',
        `FROM cod_collections c JOIN orders o ON o.orderid=c.orderid WHERE c.status='disputed' AND ${inWindow}`, [window],
        `c.orderid, c.carrier, c.collectedamount AS amount, c.remittanceid`, 'c.orderid DESC', 'c.collectedamount'),
      // Seller was paid for something that was later returned: recover it in the next settlement
      bucket('seller_paid_then_returned',
        `FROM seller_ledger l JOIN orderitems oi ON oi.orderitemid=l.orderitemid JOIN orders o ON o.orderid=l.orderid
          WHERE l.status='settled' AND oi.fulfillmentstatus='returned' AND ${inWindow}`, [window],
        `l.entryid, l.sellerid, l.orderid, l.sellernet AS amount, l.settlementid`, 'l.orderid DESC', 'l.sellernet'),
      // Delivered seller orders that never reached the seller ledger (earnings not accrued yet)
      bucket('seller_not_accrued',
        `FROM orderitems oi JOIN orders o ON o.orderid=oi.orderid JOIN products pr ON pr.productid=oi.productid
          WHERE pr.sellerid IS NOT NULL AND o.status='delivered' AND COALESCE(oi.fulfillmentstatus,'') NOT IN ('returned','cancelled')
            AND NOT EXISTS (SELECT 1 FROM seller_ledger l WHERE l.orderitemid=oi.orderitemid)
            AND o.updatedat < NOW() - make_interval(days => $2) AND ${inWindow}`, [window, accrueDays],
        `oi.orderitemid, oi.orderid, pr.sellerid, (oi.unitprice * oi.quantity) AS amount, o.updatedat`, 'o.updatedat', '(oi.unitprice * oi.quantity)'),
    ]).catch(async e => {
      // seller tables are optional (feature flag): report everything else rather than failing the whole page
      if (/seller_ledger|sellerid/.test(e.message || '')) return null;
      throw e;
    });
    const list = buckets || [];
    ok(res, {
      windowDays: window,
      flow: {
        orders: { count: m.orders_n, value: num(m.orders_value) },
        onlineReceived: num(m.online_received), refunded: num(m.refunded),
        codCollected: num(m.cod_collected), codRemitted: num(m.cod_remitted), codStillWithCouriers: num(m.cod_collected - m.cod_remitted),
      },
      settings: { codUnconfirmedDays: codDays, codRemitOverdueDays: remitDays, sellerAccrueDays: accrueDays },
      needsAttention: list.reduce((n, b) => n + b.count, 0),
      sections: list,
      notIncluded: 'Money paid from the payment gateway to your bank (gateway settlements) is not in this report: it needs the gateway settlement report to compare against.',
    });
  }));

module.exports = router;
