// services/monitor.js — what is wrong right now? Request metrics, error and webhook logs, job heartbeats, business alarms.
//
// Everything here is best-effort and must NEVER break a request: every write is wrapped and failures are swallowed.
// Request timings are kept in memory (per server process, last 60 minutes) and reset on a restart/deploy; errors,
// webhook events and job runs are kept in the database so they survive restarts.
'use strict';
const { query } = require('./sql');

const startedAt = Date.now();
const num = (name, def) => { const v = parseFloat(process.env[name]); return Number.isFinite(v) && v > 0 ? v : def; };
const one = async (sql, p) => (await query(sql, p))[0];

// ── request metrics (in memory) ─────────────────────────────────
const WINDOW_MIN = 60;
const buckets = new Map();             // minute -> { n, s2, s4, s5, durs[], routes: Map }
const minuteOf = ms => Math.floor(ms / 60000);
function bucketFor(min) {
  let b = buckets.get(min);
  if (!b) { b = { n: 0, s2: 0, s4: 0, s5: 0, durs: [], routes: new Map() }; buckets.set(min, b); }
  for (const k of buckets.keys()) if (k < min - WINDOW_MIN) buckets.delete(k);
  return b;
}
function note(status, ms, route) {
  const b = bucketFor(minuteOf(Date.now()));
  b.n++; if (status >= 500) b.s5++; else if (status >= 400) b.s4++; else b.s2++;
  if (b.durs.length < 500) b.durs.push(ms);
  const r = b.routes.get(route) || { n: 0, total: 0, max: 0 };
  r.n++; r.total += ms; r.max = Math.max(r.max, ms); b.routes.set(route, r);
}
const routeOf = req => {
  if (!req.route) return '(unmatched)';
  const path = String(req.originalUrl || req.url || '').split('?')[0];
  return path.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '/:id').replace(/\/\d+/g, '/:id').slice(0, 120);
};

let errBudget = { min: 0, n: 0 };      // at most 120 error rows a minute, so an outage cannot flood the database too
function recordError(req, status, message, route) {
  const m = minuteOf(Date.now());
  if (errBudget.min !== m) errBudget = { min: m, n: 0 };
  if (errBudget.n++ >= 120) return;
  query('INSERT INTO app_errors(method, route, status, message) VALUES($1,$2,$3,$4)',
    [String(req.method || '').slice(0, 10), String(route || '').slice(0, 200), status, String(message || `HTTP ${status}`).slice(0, 400)]).catch(() => {});
}

function requestMetrics(req, res, next) {
  const t0 = process.hrtime.bigint();
  res.on('finish', () => {
    try {
      if (req.path === '/api/health' || req.originalUrl === '/api/health') return;   // uptime pingers would skew the numbers
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      const route = routeOf(req);
      note(res.statusCode, ms, `${req.method} ${route}`);
      if (res.statusCode >= 500) recordError(req, res.statusCode, res.locals.errorMessage, route);
    } catch { /* never break a request */ }
  });
  next();
}

const pctile = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))]); };
function requestStats() {
  const now = minuteOf(Date.now()); let n = 0, s2 = 0, s4 = 0, s5 = 0; const durs = []; const routes = new Map(); const perMinute = [];
  for (let m = now - 29; m <= now; m++) {
    const b = buckets.get(m); perMinute.push({ minute: m * 60000, n: b ? b.n : 0, errors: b ? b.s5 : 0 });
  }
  for (const [m, b] of buckets) {
    if (m < now - WINDOW_MIN + 1) continue;
    n += b.n; s2 += b.s2; s4 += b.s4; s5 += b.s5; for (const d of b.durs) durs.push(d);
    for (const [k, r] of b.routes) { const x = routes.get(k) || { n: 0, total: 0, max: 0 }; x.n += r.n; x.total += r.total; x.max = Math.max(x.max, r.max); routes.set(k, x); }
  }
  const slowest = [...routes].filter(([, r]) => r.n >= 3).map(([route, r]) => ({ route, n: r.n, avgMs: Math.round(r.total / r.n), maxMs: Math.round(r.max) }))
    .sort((a, b) => b.avgMs - a.avgMs).slice(0, 5);
  return { windowMinutes: WINDOW_MIN, since: new Date(startedAt).toISOString(), total: n, ok: s2, clientErrors: s4, serverErrors: s5,
           errorRatePct: n ? Math.round(1000 * s5 / n) / 10 : 0, p50Ms: pctile(durs, 0.5), p95Ms: pctile(durs, 0.95), slowest, perMinute };
}

// ── webhook log and job heartbeats (database) ───────────────────
function recordWebhook(gateway, eventType, eventId, status, error) {
  query('INSERT INTO webhook_events(gateway, eventtype, eventid, status, error) VALUES($1,$2,$3,$4,$5)',
    [gateway, String(eventType || '').slice(0, 80) || null, String(eventId || '').slice(0, 100) || null, status, error ? String(error).slice(0, 400) : null]).catch(() => {});
}

function jobDone(name, err) {
  const failed = !!err, msg = err ? String(err.message || err).slice(0, 400) : null;
  query(`INSERT INTO job_runs(jobname, lastrunat, lastokat, lastfailat, lasterror, runs, failures)
         VALUES($1, NOW(), CASE WHEN $2::boolean THEN NULL ELSE NOW() END, CASE WHEN $2::boolean THEN NOW() ELSE NULL END, $3::varchar, 1, CASE WHEN $2::boolean THEN 1 ELSE 0 END)
         ON CONFLICT (jobname) DO UPDATE SET lastrunat=NOW(),
           lastokat = CASE WHEN $2::boolean THEN job_runs.lastokat ELSE NOW() END,
           lastfailat = CASE WHEN $2::boolean THEN NOW() ELSE job_runs.lastfailat END,
           lasterror = CASE WHEN $2::boolean THEN $3::varchar ELSE job_runs.lasterror END,
           runs = job_runs.runs + 1, failures = job_runs.failures + (CASE WHEN $2::boolean THEN 1 ELSE 0 END)`,
    [name, failed, msg]).catch(() => {});
}

// How often each job should run (minutes). A job that has run before but is more than 2x overdue is flagged.
const JOBS = { 'auto-cancel': 5, 'abandoned cart': 360, 'low stock': 1440, 'birthday': 1440, 'tier sync': 1440, 'token cleanup': 1440, 'SLA check': 1440, 'monitor alerts': 15, 'monitor cleanup': 1440, 'refund sync': 30, 'ticket tidy': 1440, 'daily digest': 1440 };

// ── setup checks (configuration only; values are never shown) ──
function setupChecks() {
  const e = process.env, has = k => !!(e[k] && String(e[k]).trim());
  const c = [];
  const add = (key, ok, severity, message, good) => c.push({ key, ok, severity: ok ? 'ok' : severity, message: ok ? good : message });
  add('razorpay_keys', has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET'), 'warn', 'Razorpay keys are not both set, so online payments in India will not work.', 'Razorpay keys are set.');
  add('razorpay_webhook', !has('RAZORPAY_KEY_ID') || has('RAZORPAY_WEBHOOK_SECRET'), 'critical', 'RAZORPAY_WEBHOOK_SECRET is not set. Every Razorpay webhook is being rejected, so refunds and late payments will not update.', 'Razorpay webhook secret is set (or Razorpay is not used).');
  add('stripe_webhook', !has('STRIPE_SECRET_KEY') || has('STRIPE_WEBHOOK_SECRET'), 'critical', 'STRIPE_WEBHOOK_SECRET is not set. Every Stripe webhook is being rejected.', 'Stripe webhook secret is set (or Stripe is not used).');
  add('email', (has('SMTP_HOST') && has('SMTP_USER') && has('SMTP_PASS')) || has('RESEND_API_KEY'), 'warn', 'No email provider is set up (SMTP_HOST, SMTP_USER and SMTP_PASS, or RESEND_API_KEY), so no emails (order confirmations, alarms) are sent.', 'An email provider is set up.');
  add('alert_email', has('SECURITY_ALERT_EMAIL'), 'warn', 'SECURITY_ALERT_EMAIL is not set, so critical alarms cannot be emailed to you.', 'Alarm email address is set.');
  add('migration_secret', !has('MIGRATION_SECRET'), 'warn', 'MIGRATION_SECRET is still set on the server. Delete it when you are not running a migration.', 'The migration secret is not left on the server.');
  add('kyc_key', e.FEATURE_SELLERS !== 'true' || has('KYC_ENCRYPTION_KEY'), 'critical', 'Sellers are enabled but KYC_ENCRYPTION_KEY is not set.', 'Seller document encryption key is set (or sellers are off).');
  add('admin_2fa', e.ADMIN_2FA_ENFORCE !== 'false', 'warn', 'Two-factor sign-in for admins is switched off (ADMIN_2FA_ENFORCE=false).', 'Admin two-factor sign-in is enforced.');
  add('cors', e.NODE_ENV !== 'production' || (has('CORS_ORIGIN') && e.CORS_ORIGIN !== '*'), 'info', 'CORS_ORIGIN is not restricted, so browsers on any website may call the API.', 'API access is limited to your own sites.');
  return c;
}

// ── business alarms ──────────────────────────────────────────────
const link = { orders: '/admin/orders', recon: '/admin/reconciliation', fraud: '/admin/fraud', returns: '/admin/returns', cod: '/admin/cod', inv: '/admin/inventory', support: '/admin/support' };
async function alarms() {
  const out = [];
  const raise = (key, severity, count, title, detail, to) => { if (count > 0) out.push({ key, severity, count, title, detail, link: to || null }); };
  const check = async (key, fn) => { try { await fn(); } catch (e) { out.push({ key: 'check_failed_' + key, severity: 'warn', count: 1, title: `Could not run the "${key}" check`, detail: String(e.message).slice(0, 200), link: null }); } };
  const REFUND_DAYS = num('REFUND_STUCK_DAYS', 7), COD_DAYS = num('COD_REMIT_OVERDUE_DAYS', 10);

  await check('paid_not_confirmed', async () => {
    const r = await one(`SELECT COUNT(*)::int AS n FROM payments p JOIN orders o ON o.orderid=p.orderid
      WHERE p.paymentstatus='completed' AND p.paymentmethod <> 'cod' AND o.status='pending' AND p.updatedat < NOW() - INTERVAL '15 minutes'`);
    raise('paid_not_confirmed', 'critical', r.n, 'Customer paid but the order is still "pending"', 'Money was received, yet the order was never confirmed. Open the order and confirm or refund it.', link.orders);
  });
  await check('failed_payments', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM payments WHERE paymentstatus='failed' AND createdat > NOW() - INTERVAL '1 hour'");
    raise('failed_payments', r.n >= 15 ? 'critical' : 'warn', r.n >= 5 ? r.n : 0, 'Many payments failed in the last hour', 'Check the payment gateway status page and your keys. This can mean the gateway is down or checkout is broken.', link.orders);
  });
  await check('refunds_unconfirmed', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM refunds WHERE status='requested' AND requestedat < NOW() - INTERVAL '15 minutes'");
    raise('refunds_unconfirmed', 'critical', r.n, 'Refund sent but the gateway never confirmed', 'The request may or may not have reached the gateway. Use "Check with gateway" before trying again.', link.recon);
  });
  await check('cancelled_not_refunded', async () => {
    const counted = require('./refunds').COUNTED;
    const r = await one(`SELECT COUNT(*)::int AS n FROM (SELECT p.amount AS paid, COALESCE((SELECT SUM(rf.amount) FROM refunds rf WHERE rf.paymentid=p.paymentid AND rf.status = ANY($1)),0) AS refunded
        FROM orders o JOIN payments p ON p.orderid=o.orderid AND p.paymentstatus IN ('completed','partially_refunded') AND LOWER(COALESCE(o.paymentmethod,'')) <> 'cod'
       WHERE o.status='cancelled' AND o.updatedat < NOW() - INTERVAL '1 hour' AND o.updatedat > NOW() - INTERVAL '60 days') x WHERE x.paid - x.refunded > 0.005`, [counted]);
    raise('cancelled_not_refunded', 'critical', r.n, 'Cancelled orders where the customer paid but was not refunded', 'The money is still with us. Open Reconcile and refund these.', link.recon);
  });
  await check('refunds_stuck', async () => {
    const r = await one(`SELECT COUNT(*)::int AS n FROM refunds WHERE status='processing' AND requestedat < NOW() - make_interval(days => $1::int)`, [REFUND_DAYS]);
    raise('refunds_stuck', 'warn', r.n, `Refund still processing after ${REFUND_DAYS} days`, 'Ask the gateway or check the customer\'s bank.', link.recon);
  });
  await check('refunds_failed', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM refunds WHERE status='failed' AND requestedat > NOW() - INTERVAL '7 days'");
    raise('refunds_failed', 'warn', r.n, 'Refunds failed in the last 7 days', 'The customer has not been paid back. Retry or refund by another route.', link.recon);
  });
  await check('webhooks_failed', async () => {
    const r = await one("SELECT COUNT(*) FILTER (WHERE status='failed')::int AS f, COUNT(*) FILTER (WHERE status='rejected')::int AS x FROM webhook_events WHERE receivedat > NOW() - INTERVAL '24 hours'");
    raise('webhooks_failed', 'critical', r.f, 'Payment webhooks failed to process (last 24h)', 'We received the gateway message but hit an error handling it. See the webhook log below.');
    raise('webhooks_rejected', 'warn', r.x, 'Payment webhooks rejected (last 24h)', 'The signature did not match. Usually the webhook secret on Render differs from the one in the gateway dashboard.');
  });
  await check('webhooks_silent', async () => {
    const r = await one(`SELECT (SELECT COUNT(*) FROM payments WHERE paymentstatus='completed' AND paymentmethod <> 'cod' AND updatedat > NOW() - INTERVAL '3 days')::int AS paid,
                                (SELECT COUNT(*) FROM webhook_events WHERE receivedat > NOW() - INTERVAL '3 days')::int AS hooks`);
    raise('webhooks_silent', 'warn', r.paid > 0 && r.hooks === 0 ? r.paid : 0, 'Online payments received but no webhook arrived in 3 days', 'The gateway may not be able to reach us. Check the webhook URL and that events are switched on.');
  });
  await check('server_errors', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM app_errors WHERE occurredat > NOW() - INTERVAL '1 hour'");
    raise('server_errors', r.n >= 20 ? 'critical' : 'warn', r.n >= 5 ? r.n : 0, 'Server errors in the last hour', 'See the recent errors list below for which routes are failing.');
  });
  await check('support', async () => {
    const u = (await query(`SELECT COUNT(*)::int AS n FROM support_tickets WHERE priority='urgent' AND status IN ('open','in_progress','waiting_customer') AND acknowledgedat IS NULL AND createdat < NOW() - INTERVAL '1 hour'`))[0];
    raise('support_urgent', 'critical', u.n, 'Urgent customer report not looked at for over 1 hour', 'A customer reported safety, fraud, an unauthorised payment or a hacked account. Open it, reply, and mark it acknowledged.', link.support);
    const o = (await query(`SELECT COUNT(*)::int AS n FROM support_tickets WHERE status IN ('open','in_progress','waiting_customer') AND acknowledgedat IS NULL AND createdat < NOW() - INTERVAL '48 hours'`))[0];
    raise('support_overdue', 'warn', o.n, 'Complaints with no reply after 48 hours', 'The published policy promises an acknowledgement within 48 hours.', link.support);
  });
  await check('orders_not_shipped', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM orders WHERE status IN ('confirmed','processing') AND updatedat < NOW() - INTERVAL '3 days'");
    raise('orders_not_shipped', 'warn', r.n, 'Confirmed orders not shipped for 3+ days', 'Customers are waiting. Ship them or contact the customer.', link.orders);
  });
  await check('shipments', async () => {
    const list = await require('./tracking').problems();
    const n = k => list.filter(x => x.issue === k).length;
    raise('shipments_attempts', 'warn', n('attempts'), 'Parcels with 2 or more failed delivery attempts', 'Call the customer and the courier before it is sent back.', link.orders);
    raise('shipments_late', 'warn', n('late'), 'Shipped parcels past their expected delivery date', 'Ask the courier for the parcel status and update the customer.', link.orders);
    raise('shipments_ofd', 'warn', n('ofd_stuck'), 'Parcels "out for delivery" for more than a day', 'The delivery may have failed without an update. Check with the courier.', link.orders);
    raise('shipments_stuck', 'warn', n('stuck'), 'Shipped parcels with no update for 48 hours', 'Add a tracking step, or ask the courier where it is.', link.orders);
  });
  await check('shipped_overdue', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM orders WHERE status='shipped' AND updatedat < NOW() - INTERVAL '10 days'");
    raise('shipped_overdue', 'warn', r.n, 'Shipped orders not delivered after 10 days', 'Ask the courier; the parcel may be lost.', link.orders);
  });
  await check('returns_waiting', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM return_requests WHERE status IN ('requested','disputed') AND createdat < NOW() - INTERVAL '3 days'");
    raise('returns_waiting', 'warn', r.n, 'Return requests waiting 3+ days for a decision', 'Customers are waiting for an answer.', link.returns);
  });
  await check('fraud_waiting', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM order_risk r JOIN orders o ON o.orderid=r.orderid WHERE r.reviewstatus='pending' AND o.orderdate < NOW() - INTERVAL '24 hours'");
    raise('fraud_waiting', 'warn', r.n, 'Flagged orders waiting over a day for review', 'These orders are held or at risk. Clear or block them.', link.fraud);
  });
  await check('cod_overdue', async () => {
    const r = await one(`SELECT COUNT(*)::int AS n FROM cod_collections WHERE status='collected' AND collectedon < CURRENT_DATE - $1::int`, [COD_DAYS]);
    raise('cod_overdue', 'warn', r.n, `Courier has held COD cash for over ${COD_DAYS} days`, 'Chase the courier for the remittance.', link.cod);
  });
  await check('stock', async () => {
    const r = await one("SELECT COUNT(*)::int AS n FROM products WHERE isactive = true AND stockquantity <= 0");
    raise('stock_out', 'info', r.n, 'Active products are out of stock', 'They cannot be bought until restocked.', link.inv);
  });
  await check('jobs', async () => {
    const rows = await query('SELECT * FROM job_runs');
    const failing = rows.filter(j => j.lastfailat && (!j.lastokat || new Date(j.lastfailat) > new Date(j.lastokat)));
    raise('jobs_failing', 'warn', failing.length, 'Scheduled jobs are failing', failing.map(j => `${j.jobname}: ${j.lasterror}`).join(' | ').slice(0, 300));
    const late = rows.filter(j => JOBS[j.jobname] && j.lastrunat && Date.now() - new Date(j.lastrunat).getTime() > (2 * JOBS[j.jobname] + 10) * 60000);
    raise('jobs_late', 'warn', late.length, 'Scheduled jobs have stopped running', late.map(j => j.jobname).join(', '));
  });
  for (const s of setupChecks()) if (!s.ok && s.severity !== 'info') out.push({ key: 'setup_' + s.key, severity: s.severity, count: 1, title: 'Setup problem', detail: s.message, link: null });
  const rank = { critical: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
}
const overallStatus = list => list.some(a => a.severity === 'critical') ? 'critical' : list.some(a => a.severity === 'warn') ? 'warn' : 'ok';

// ── live probes (called on request, not on every page load) ─────
const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} did not answer in ${ms / 1000}s`)), ms))]);
const errText = e => String(e?.message || e?.error?.description || (typeof e?.error === 'string' ? e.error : '') || (e?.statusCode ? `HTTP ${e.statusCode}` : '') || (typeof e === 'string' ? e : 'The service did not respond')).slice(0, 200);
async function timed(fn) { const t = Date.now(); try { await fn(); return { ok: true, ms: Date.now() - t }; } catch (e) { return { ok: false, ms: Date.now() - t, error: errText(e) }; } }
async function probe() {
  const PS = require('./payment');
  const r = {};
  r.database = await timed(() => withTimeout(query('SELECT 1'), 5000, 'Database'));
  r.razorpay = process.env.RAZORPAY_KEY_ID ? await timed(() => withTimeout(PS.razorpay_ping(), 6000, 'Razorpay')) : { ok: null, note: 'Not set up' };
  r.stripe = process.env.STRIPE_SECRET_KEY ? await timed(() => withTimeout(PS.stripe_ping(), 6000, 'Stripe')) : { ok: null, note: 'Not set up' };
  const mail = require('./email');
  r.email = mail.smtpOn() ? await timed(() => withTimeout(mail.verifySmtp(), 8000, 'The mail server'))   // logs in to the SMTP server without sending anything
          : process.env.RESEND_API_KEY ? { ok: true, note: 'Resend key is set (a live send is not attempted here)' } : { ok: null, note: 'Not set up' };
  return r;
}

// ── email on critical alarms (every 15 minutes; once per alarm, repeated after 24h while it stays critical) ──
async function evaluateAndAlert() {
  const list = await alarms();
  const crit = list.filter(a => a.severity === 'critical');
  const known = await query('SELECT * FROM monitor_alerts');
  const active = new Set(crit.map(a => a.key));
  for (const k of known) if (!active.has(k.alertkey)) await query('DELETE FROM monitor_alerts WHERE alertkey=$1', [k.alertkey]);   // resolved
  const to = process.env.SECURITY_ALERT_EMAIL;
  const due = crit.filter(a => { const k = known.find(x => x.alertkey === a.key); return !k || !k.lastsentat || Date.now() - new Date(k.lastsentat).getTime() > 24 * 3600 * 1000; });
  for (const a of crit) if (!known.find(x => x.alertkey === a.key)) await query('INSERT INTO monitor_alerts(alertkey) VALUES($1) ON CONFLICT DO NOTHING', [a.key]);
  if (!due.length) return { critical: crit.length, emailed: 0 };
  if (!to) { console.warn('[MONITOR] critical alarms but SECURITY_ALERT_EMAIL is not set:', due.map(a => a.key).join(', ')); return { critical: crit.length, emailed: 0 }; }
  const email = require('./email');
  await email.sendSecurityAlert({ to, subject: `[Deemona] ${due.length} critical alarm${due.length > 1 ? 's' : ''}`, heading: 'Something needs attention now',
    lines: [...due.map(a => `${a.title} (${a.count}). ${a.detail}`), 'Open Admin → Monitor for details.'] });
  for (const a of due) await query('UPDATE monitor_alerts SET lastsentat=NOW() WHERE alertkey=$1', [a.key]);
  return { critical: crit.length, emailed: due.length };
}

async function cleanup() {
  await query("DELETE FROM app_errors WHERE occurredat < NOW() - INTERVAL '90 days'");
  await query("DELETE FROM webhook_events WHERE receivedat < NOW() - INTERVAL '90 days'");
}

module.exports = { requestMetrics, requestStats, recordError, recordWebhook, jobDone, setupChecks, alarms, overallStatus, probe, evaluateAndAlert, cleanup, JOBS, startedAt };
