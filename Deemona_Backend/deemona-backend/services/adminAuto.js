// services/adminAuto.js — the routine admin work the system does itself, and the "needs you" queue for the rest.
//
// What runs without anyone: checking unfinished refunds with the gateway, closing tickets that have gone quiet,
// and a morning summary email. What it NEVER does on its own: approve a return, send a new refund, approve a seller,
// clear or block an order. Those stay one tap for a person; this file only gathers and explains them (queue()).
// Every automatic change is recorded in the audit log (refunds) or on the ticket thread (tickets).
'use strict';
const { query } = require('./sql');
const one = async (sql, p) => (await query(sql, p))[0];
const num = v => Math.round(parseFloat(v || 0) * 100) / 100;
const RETURN_WINDOW = () => Math.max(0, parseInt(process.env.RETURN_WINDOW_DAYS || '7', 10) || 7);
const STALE_RESOLVED_DAYS = () => Math.max(1, parseInt(process.env.TICKET_AUTO_CLOSE_DAYS || '7', 10) || 7);
const STALE_WAITING_DAYS = () => Math.max(2, parseInt(process.env.TICKET_WAITING_RESOLVE_DAYS || '14', 10) || 14);

// ── 1. Refunds: ask the gateway about every unfinished refund (same check as the Reconcile page's button) ──
async function syncRefunds() {
  const refunds = require('./refunds');
  const rows = await query(`SELECT refundid FROM refunds WHERE status IN ('requested','processing') AND gateway IN ('razorpay','stripe')
                            AND requestedat < NOW() - INTERVAL '10 minutes' ORDER BY requestedat LIMIT 50`);
  const tally = {};
  for (const r of rows) {
    try { const x = await refunds.syncOne(r.refundid, { actorType: 'system' }); tally[x.result] = (tally[x.result] || 0) + 1; }
    catch (e) { tally.error = (tally.error || 0) + 1; if (e.status === 503) break; }   // gateway not set up: stop early
  }
  return { checked: rows.length, tally };
}

// ── 2. Tickets: quiet ones close themselves, with a note on the thread ──
async function closeStaleTickets() {
  const closed = await query(`UPDATE support_tickets SET status='closed', updatedat=NOW() WHERE status='resolved'
      AND COALESCE(resolvedat, updatedat) < NOW() - ($1 * INTERVAL '1 day') RETURNING ticketid`, [STALE_RESOLVED_DAYS()]);
  const resolved = await query(`UPDATE support_tickets SET status='resolved', resolvedat=NOW(), updatedat=NOW() WHERE status='waiting_customer'
      AND updatedat < NOW() - ($1 * INTERVAL '1 day') RETURNING ticketid`, [STALE_WAITING_DAYS()]);
  const note = (t, text) => query(`INSERT INTO support_messages(ticketid, author, body, internal) VALUES($1,'system',$2,true)`, [t.ticketid, text]);
  for (const t of closed) await note(t, `Closed automatically: resolved for more than ${STALE_RESOLVED_DAYS()} days with no new message.`);
  for (const t of resolved) await note(t, `Marked resolved automatically: no reply from the customer for ${STALE_WAITING_DAYS()} days. A new message reopens it.`);
  return { closed: closed.length, resolved: resolved.length };
}

// ── 3. The queue: everything that needs a decision, with the facts and a suggestion ──
const LIMIT = 8;

async function returnsQueue() {
  const rows = await query(`SELECT r.returnid, r.orderid, r.customerid, r.reason, r.status, r.refundamount, r.createdat,
        o.totalamount, o.paymentmethod, c.firstname, c.email,
        (SELECT COUNT(*)::int FROM return_requests x WHERE x.customerid=r.customerid AND x.returnid<>r.returnid AND x.createdat > NOW() - INTERVAL '90 days') AS othersrecent,
        (SELECT COUNT(*)::int FROM order_risk k JOIN orders ko ON ko.orderid=k.orderid WHERE ko.customerid=r.customerid AND k.level='high') AS highrisk,
        (SELECT COALESCE(SUM(ri.itemamount),0) FROM return_items ri WHERE ri.returnid=r.returnid) AS itemsvalue
      FROM return_requests r JOIN orders o ON o.orderid=r.orderid JOIN customers c ON c.customerid=r.customerid
      WHERE r.status IN ('requested','disputed') ORDER BY (r.status='disputed') DESC, r.createdat LIMIT ${LIMIT}`);
  const total = (await one("SELECT COUNT(*)::int n FROM return_requests WHERE status IN ('requested','disputed')")).n;
  return { total, items: rows.map(r => {
    const flags = [];
    if (r.status === 'disputed') flags.push('Customer disputed an earlier rejection');
    if (r.othersrecent >= 2) flags.push(`${r.othersrecent} other returns in the last 90 days`);
    if (r.highrisk > 0) flags.push('Customer has a high-risk order on record');
    if (r.reason === 'not_received') flags.push('Says "not received": check shipment tracking first');
    const value = num(r.itemsvalue) || num(r.refundamount);
    if (value >= 5000) flags.push('High value item');
    const look = flags.length === 0 ? 'Looks routine' : 'Check first';
    return { id: r.returnid, orderId: r.orderid, customer: r.firstname || r.email, reason: r.reason, status: r.status, value,
             waitingDays: Math.floor((Date.now() - new Date(r.createdat).getTime()) / 86400000), suggestion: look, flags, link: '/admin/returns' };
  }) };
}

async function fraudQueue() {
  const rows = await query(`SELECT r.orderid, r.score, r.level, r.reasons, o.totalamount, o.paymentmethod, c.firstname, c.email
      FROM order_risk r JOIN orders o ON o.orderid=r.orderid JOIN customers c ON c.customerid=o.customerid
      WHERE r.reviewstatus='pending' ORDER BY r.score DESC LIMIT ${LIMIT}`);
  const total = (await one("SELECT COUNT(*)::int n FROM order_risk WHERE reviewstatus='pending'")).n;
  return { total, items: rows.map(r => {
    let reasons = []; try { reasons = JSON.parse(r.reasons || '[]').map(x => x.detail || x.code).filter(Boolean).slice(0, 3); } catch { /* keep empty */ }
    return { orderId: r.orderid, customer: r.firstname || r.email, value: num(r.totalamount), method: r.paymentmethod, score: r.score, level: r.level,
             suggestion: r.level === 'high' ? 'Likely block: check before shipping' : 'Check before shipping', flags: reasons, link: '/admin/fraud' };
  }) };
}

const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i, PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/i;
async function sellersQueue() {
  const rows = await query(`SELECT s.sellerid, s.businessname, s.status, s.gstnumber, s.pannumber, s.createdat,
        (SELECT COUNT(*)::int FROM seller_kyc_documents d WHERE d.sellerid=s.sellerid) AS docs,
        (SELECT COUNT(*)::int FROM seller_kyc_documents d WHERE d.sellerid=s.sellerid AND d.status='submitted') AS docsnew,
        (SELECT ARRAY_AGG(DISTINCT d.doctype) FROM seller_kyc_documents d WHERE d.sellerid=s.sellerid) AS types
      FROM sellers s WHERE s.status IN ('pending','under_review') ORDER BY s.createdat LIMIT ${LIMIT}`);
  const total = (await one("SELECT COUNT(*)::int n FROM sellers WHERE status IN ('pending','under_review')")).n;
  return { total, items: rows.map(s => {
    const flags = [];
    if (!s.gstnumber) flags.push('No GST number'); else if (!GST_RE.test(s.gstnumber)) flags.push('GST number does not look valid');
    if (!s.pannumber) flags.push('No PAN'); else if (!PAN_RE.test(s.pannumber)) flags.push('PAN does not look valid');
    const types = s.types || [];
    for (const need of ['pan', 'bank_proof']) if (!types.includes(need)) flags.push(`Missing document: ${need.replace('_', ' ')}`);
    if (s.docs === 0) flags.push('No documents uploaded');
    return { id: s.sellerid, name: s.businessname, status: s.status, waitingDays: Math.floor((Date.now() - new Date(s.createdat).getTime()) / 86400000),
             suggestion: flags.length === 0 ? 'Documents complete: ready for your review' : 'Incomplete: ask the seller', flags, link: '/admin/sellers' };
  }) };
}

async function ordersQueue() {
  const t = await one(`SELECT COUNT(*)::int n, MIN(o.updatedat) oldest FROM orders o WHERE o.status IN ('confirmed','processing')
      AND NOT EXISTS (SELECT 1 FROM order_risk r WHERE r.orderid=o.orderid AND r.reviewstatus IN ('pending','blocked'))`);
  const late = (await one(`SELECT COUNT(*)::int n FROM orders WHERE status IN ('confirmed','processing') AND updatedat < NOW() - INTERVAL '2 days'`)).n;
  return { total: t.n, late, oldestDays: t.oldest ? Math.floor((Date.now() - new Date(t.oldest).getTime()) / 86400000) : 0, link: '/admin/orders' };
}

async function refundsQueue() {
  const r = await one(`SELECT COUNT(*) FILTER (WHERE status IN ('requested','processing'))::int pending,
      COUNT(*) FILTER (WHERE status='failed' AND requestedat > NOW() - INTERVAL '7 days')::int failed FROM refunds`);
  const cancelled = (await one(`SELECT COUNT(*)::int n FROM orders o WHERE o.status='cancelled' AND EXISTS (SELECT 1 FROM payments p WHERE p.orderid=o.orderid AND p.paymentstatus='completed')
      AND NOT EXISTS (SELECT 1 FROM refunds f WHERE f.orderid=o.orderid)`)).n;
  return { pending: r.pending, failed: r.failed, cancelledNotRefunded: cancelled, total: r.failed + cancelled, link: '/admin/reconciliation' };
}

async function shipmentsQueue() {
  const list = await require('./tracking').problems();
  return { total: list.length, items: list.slice(0, LIMIT), link: '/admin/orders' };
}

async function supportQueue() {
  const r = await one(`SELECT COUNT(*) FILTER (WHERE status IN ('open','in_progress','waiting_customer'))::int active,
      COUNT(*) FILTER (WHERE priority='urgent' AND status IN ('open','in_progress','waiting_customer'))::int urgent,
      COUNT(*) FILTER (WHERE status IN ('open','in_progress','waiting_customer') AND acknowledgedat IS NULL)::int unanswered FROM support_tickets`);
  return { total: r.unanswered, active: r.active, urgent: r.urgent, link: '/admin/support' };
}

async function queue() {
  const part = async (fn, empty) => { try { return await fn(); } catch (e) { console.error('[ADMIN-AUTO] queue part failed:', e.message); return { ...empty, error: true }; } };
  const [returns, fraud, sellers, orders, refunds, support, shipments] = await Promise.all([
    part(returnsQueue, { total: 0, items: [] }), part(fraudQueue, { total: 0, items: [] }), part(sellersQueue, { total: 0, items: [] }),
    part(ordersQueue, { total: 0, late: 0 }), part(refundsQueue, { total: 0 }), part(supportQueue, { total: 0, urgent: 0 }), part(shipmentsQueue, { total: 0, items: [] })]);
  const needsYou = returns.total + fraud.total + sellers.total + refunds.total + support.total + shipments.total;
  return { needsYou, returns, fraud, sellers, orders, refunds, support, shipments, generatedAt: new Date().toISOString() };
}

// ── 4. Morning summary email ──
async function digestData() {
  const y = await one(`SELECT COUNT(*)::int orders, COALESCE(SUM(totalamount) FILTER (WHERE status NOT IN ('cancelled')),0) revenue,
      COUNT(*) FILTER (WHERE status='cancelled')::int cancelled FROM orders WHERE orderdate >= NOW() - INTERVAL '24 hours'`);
  const q = await queue();
  let alarms = [];
  try { alarms = (await require('./monitor').alarms()).filter(a => a.severity === 'critical' || a.severity === 'warn'); } catch { /* digest still goes out */ }
  return { y, q, alarms };
}

async function sendDigest() {
  const to = process.env.DIGEST_EMAIL || process.env.SECURITY_ALERT_EMAIL;
  if (!to) return { sent: false, reason: 'no_recipient' };
  const { y, q, alarms } = await digestData();
  const app = process.env.APP_URL || 'https://deemona-frontend-uee7.onrender.com';
  const lines = [
    `Last 24 hours: ${y.orders} orders, revenue ₹${num(y.revenue).toLocaleString('en-IN')}, ${y.cancelled} cancelled.`,
    q.needsYou === 0 ? 'Nothing needs you right now.' : `${q.needsYou} things need you:`,
    q.returns.total ? `• ${q.returns.total} returns waiting for a decision` : null,
    q.fraud.total ? `• ${q.fraud.total} risky orders waiting for review before shipping` : null,
    q.sellers.total ? `• ${q.sellers.total} sellers waiting for approval` : null,
    q.refunds.total ? `• ${q.refunds.failed} failed refunds and ${q.refunds.cancelledNotRefunded} cancelled paid orders not refunded` : null,
    q.shipments.total ? `• ${q.shipments.total} shipped parcels need attention (failed attempts, late or no update)` : null,
    q.support.total ? `• ${q.support.total} complaints not yet answered${q.support.urgent ? ` (${q.support.urgent} URGENT)` : ''}` : null,
    q.orders.total ? `${q.orders.total} orders are ready to ship${q.orders.late ? `, ${q.orders.late} waiting more than 2 days` : ''}.` : 'No orders waiting to ship.',
    alarms.length ? `Monitor: ${alarms.map(a => a.title).slice(0, 5).join('; ')}.` : 'Monitor: all clear.',
    `Open the queue: ${app}/admin/today`,
  ].filter(Boolean);
  await require('./email').sendSecurityAlert({ to, subject: `Deemona daily summary: ${q.needsYou ? q.needsYou + ' need you' : 'all clear'}`, heading: 'Deemona daily summary', lines });
  return { sent: true, needsYou: q.needsYou };
}

module.exports = { syncRefunds, closeStaleTickets, queue, sendDigest, digestData };
