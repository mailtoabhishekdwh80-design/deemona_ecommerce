// services/fraud.js — rule-based order risk scoring.
//
// This is a set of plain, explainable rules, not a model. Each rule that fires adds points and a human-readable reason,
// so an admin can see exactly why an order was flagged. Scores: 0-29 low, 30-59 medium, 60+ high.
// Medium and high orders go to the review queue. NOTHING is blocked or cancelled automatically, and an order that
// cannot be scored is simply left alone (scoring must never break checkout).
// Set FRAUD_AUTO_HOLD=true to also move HIGH orders that are still 'pending' to 'on_hold' until an admin clears them.
'use strict';
const { query } = require('./sql');

const num = (name, def) => { const v = parseFloat(process.env[name]); return Number.isFinite(v) ? v : def; };
const LIMITS = () => ({
  codHigh:      num('FRAUD_COD_HIGH_VALUE', 20000),   // COD above this is riskier (cash-on-delivery refusals cost shipping both ways)
  newAcctValue: num('FRAUD_NEW_ACCOUNT_VALUE', 10000),
  bigOrder:     num('FRAUD_BIG_ORDER', 50000),
  mediumAt:     num('FRAUD_MEDIUM_SCORE', 30),
  highAt:       num('FRAUD_HIGH_SCORE', 60),
});

const one = async (sql, p) => (await query(sql, p))[0];
// Compare addresses ignoring case, spacing and punctuation so "12, MG Road" and "12 mg road" match.
const normAddr = a => String(a || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function evaluate(orderId) {
  const L = LIMITS();
  const o = await one(
    `SELECT o.orderid, o.customerid, o.totalamount, o.paymentmethod, o.shippingaddress, o.orderdate,
            c.registrationdate, (SELECT COUNT(*)::int FROM orders x WHERE x.customerid=o.customerid AND x.orderid<>o.orderid AND x.status NOT IN ('cancelled')) AS prior_orders
       FROM orders o JOIN customers c ON c.customerid=o.customerid WHERE o.orderid=$1`, [orderId]);
  if (!o) return null;
  const total = Number(o.totalamount);
  const cod = String(o.paymentmethod || '').toLowerCase() === 'cod';
  const reasons = [];
  const add = (code, points, detail) => reasons.push({ code, points, detail });

  if (cod && total >= L.codHigh) add('cod_high_value', 25, `Cash on delivery for ₹${total.toLocaleString('en-IN')} (limit ₹${L.codHigh.toLocaleString('en-IN')})`);
  if (total >= L.bigOrder) add('big_order', 10, `Order value ₹${total.toLocaleString('en-IN')}`);

  const ageHours = o.registrationdate ? (Date.now() - new Date(o.registrationdate).getTime()) / 3600000 : null;
  if (ageHours !== null && ageHours < 24 && total >= L.newAcctValue)
    add('new_account', 20, `Account is ${ageHours < 1 ? 'under an hour' : Math.round(ageHours) + ' hours'} old and the order is ₹${total.toLocaleString('en-IN')}`);

  // Burst of orders from one customer
  const burst = await one(
    `SELECT COUNT(*) FILTER (WHERE orderdate > NOW() - INTERVAL '1 hour')::int AS h1,
            COUNT(*) FILTER (WHERE orderdate > NOW() - INTERVAL '24 hours')::int AS h24
       FROM orders WHERE customerid=$1 AND orderid<>$2`, [o.customerid, orderId]);
  if (burst.h1 >= 2) add('order_burst', 25, `${burst.h1 + 1} orders from this customer within an hour`);
  else if (burst.h24 >= 4) add('order_burst', 15, `${burst.h24 + 1} orders from this customer within 24 hours`);

  // Many different accounts shipping to the same address (typical of promo abuse and card testing)
  const addr = normAddr(o.shippingaddress);
  if (addr.length >= 10) {
    const rows = await query(
      `SELECT customerid, shippingaddress FROM orders WHERE customerid<>$1 AND orderdate > NOW() - INTERVAL '30 days' AND shippingaddress IS NOT NULL`, [o.customerid]);
    const others = new Set(rows.filter(r => normAddr(r.shippingaddress) === addr).map(r => r.customerid));
    if (others.size >= 2) add('shared_address', 30, `${others.size} other accounts shipped to this address in the last 30 days`);
  }

  // Repeated failed payments right before this order
  const failed = await one(
    `SELECT COUNT(*)::int AS n FROM payments p JOIN orders x ON x.orderid=p.orderid
      WHERE x.customerid=$1 AND p.paymentstatus='failed' AND p.createdat > NOW() - INTERVAL '1 hour'`, [o.customerid]);
  if (failed.n >= 3) add('failed_payments', 20, `${failed.n} failed payments in the last hour`);

  // Return history. "Not received" claims and many returns matter most, especially on COD.
  const ret = await one(
    `SELECT COUNT(*)::int AS n, COUNT(*) FILTER (WHERE reason='not_received')::int AS nr
       FROM return_requests WHERE customerid=$1 AND status NOT IN ('cancelled','rejected_final')`, [o.customerid]);
  if (ret.nr >= 1) add('not_received_history', cod ? 30 : 20, `${ret.nr} earlier "not received" claim${ret.nr > 1 ? 's' : ''}`);
  if (o.prior_orders >= 3 && ret.n >= 2 && ret.n / o.prior_orders >= 0.4) add('high_return_rate', 20, `${ret.n} returns on ${o.prior_orders} earlier orders`);

  // Failed COD deliveries: the customer refused or was unreachable
  if (cod) {
    const refused = await one(
      `SELECT COUNT(*)::int AS n FROM cod_collections cc JOIN orders x ON x.orderid=cc.orderid WHERE x.customerid=$1 AND cc.status='not_collected'`, [o.customerid]);
    if (refused.n >= 1) add('cod_refused_before', 35, `${refused.n} earlier COD order${refused.n > 1 ? 's' : ''} refused or not collected`);
  }

  // One line with a very large quantity
  const bulk = await one('SELECT COALESCE(MAX(quantity),0)::int AS q FROM orderitems WHERE orderid=$1', [orderId]);
  if (bulk.q >= 10) add('bulk_quantity', 10, `A single item is ordered ${bulk.q} times`);

  const score = reasons.reduce((s, r) => s + r.points, 0);
  const level = score >= L.highAt ? 'high' : score >= L.mediumAt ? 'medium' : 'low';
  return { orderId, score, level, reasons };
}

// Score an order and save the result. A re-score never overwrites an admin's decision.
async function assessOrder(orderId) {
  const r = await evaluate(orderId);
  if (!r) return null;
  const review = r.level === 'low' ? 'none' : 'pending';
  await query(
    `INSERT INTO order_risk(orderid, score, level, reasons, reviewstatus)
     VALUES($1,$2,$3,$4,$5)
     ON CONFLICT (orderid) DO UPDATE SET score=EXCLUDED.score, level=EXCLUDED.level, reasons=EXCLUDED.reasons,
       reviewstatus = CASE WHEN order_risk.reviewstatus IN ('cleared','blocked') THEN order_risk.reviewstatus ELSE EXCLUDED.reviewstatus END,
       updatedat=NOW()`,
    [orderId, r.score, r.level, JSON.stringify(r.reasons), review]);
  if (r.level === 'high' && process.env.FRAUD_AUTO_HOLD === 'true') {
    const held = await query("UPDATE orders SET status='on_hold', updatedat=NOW() WHERE orderid=$1 AND status='pending' RETURNING orderid", [orderId]);
    if (held.length) await query(
      "INSERT INTO orderstatushistory(orderid,fromstatus,tostatus,changedby,note,changedat) VALUES($1,'pending','on_hold','system','Held for fraud review (score '||$2||')',NOW())", [orderId, r.score]).catch(() => {});
  }
  return r;
}

module.exports = { evaluate, assessOrder, LIMITS };
