// routes/monitor.js — monitoring (mounted at /api/admin/monitor). Admin / super_admin only; read-only except the two test buttons.
//
//   GET  /overview   alarms, server and request stats, recent errors, webhook log, job heartbeats, setup checks
//   POST /probe      live reachability check of the database and the payment gateways (called by a button, not on page load)
//   POST /test-alert send a test email to SECURITY_ALERT_EMAIL so you know alarms will reach you
'use strict';
const router = require('express').Router();
const { query } = require('../services/sql');
const { ok, fail, wrap, authenticate, limiters } = require('../middleware');
const monitor = require('../services/monitor');

const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

router.get('/overview', authenticate, financeAdmin, wrap(async (req, res) => {
  const [alarms, errCount, recentErrors, hooks, lastHooks, hookProblems, jobRows] = await Promise.all([
    monitor.alarms(),
    query("SELECT COUNT(*) FILTER (WHERE occurredat > NOW() - INTERVAL '1 hour')::int AS h1, COUNT(*) FILTER (WHERE occurredat > NOW() - INTERVAL '24 hours')::int AS h24 FROM app_errors"),
    query('SELECT occurredat, method, route, status, message FROM app_errors ORDER BY occurredat DESC LIMIT 10'),
    query("SELECT status, COUNT(*)::int AS n FROM webhook_events WHERE receivedat > NOW() - INTERVAL '24 hours' GROUP BY status"),
    query('SELECT gateway, MAX(receivedat) AS last FROM webhook_events GROUP BY gateway'),
    query("SELECT gateway, eventtype, status, error, receivedat FROM webhook_events WHERE status <> 'processed' ORDER BY receivedat DESC LIMIT 10"),
    query('SELECT * FROM job_runs'),
  ]);
  const byJob = Object.fromEntries(jobRows.map(j => [j.jobname, j]));
  const jobs = Object.entries(monitor.JOBS).map(([name, every]) => {
    const j = byJob[name];
    const failing = j && j.lastfailat && (!j.lastokat || new Date(j.lastfailat) > new Date(j.lastokat));
    const late = j && j.lastrunat && Date.now() - new Date(j.lastrunat).getTime() > (2 * every + 10) * 60000;
    return { name, everyMinutes: every, lastRunAt: j?.lastrunat || null, lastOkAt: j?.lastokat || null, lastFailAt: j?.lastfailat || null, lastError: failing ? j.lasterror : null,
             runs: j?.runs || 0, failures: j?.failures || 0, state: !j ? 'waiting' : failing ? 'failing' : late ? 'late' : 'ok' };
  });
  const mem = process.memoryUsage();
  ok(res, {
    status: monitor.overallStatus(alarms), generatedAt: new Date().toISOString(), alarms,
    server: { uptimeSeconds: Math.round(process.uptime()), startedAt: new Date(monitor.startedAt).toISOString(), nodeVersion: process.version, env: process.env.NODE_ENV || 'development', memoryMb: Math.round(mem.rss / 1048576) },
    requests: monitor.requestStats(),
    errors: { lastHour: errCount[0].h1, last24h: errCount[0].h24, recent: recentErrors },
    webhooks: { last24h: Object.fromEntries(['processed', 'failed', 'rejected'].map(k => [k, hooks.find(h => h.status === k)?.n || 0])),
                lastReceived: Object.fromEntries(lastHooks.map(h => [h.gateway, h.last])), recentProblems: hookProblems },
    jobs, setup: monitor.setupChecks(),
  });
}));

router.post('/probe', limiters.write, authenticate, financeAdmin, wrap(async (req, res) => ok(res, await monitor.probe())));

router.post('/test-alert', limiters.write, authenticate, financeAdmin, wrap(async (req, res) => {
  const to = process.env.SECURITY_ALERT_EMAIL;
  if (!to) return fail(res, 'SECURITY_ALERT_EMAIL is not set on the server, so there is nowhere to send alarms.', 422);
  try {
    await require('../services/email').sendSecurityAlert({ to, subject: '[Deemona] Test alarm', heading: 'This is a test alarm', lines: ['If you can read this, critical alarms will reach you.', `Sent by ${req.user.email || 'an admin'}.`] });
  } catch (e) { return fail(res, `The email could not be sent: ${String(e.message).slice(0, 200)}`, 502); }
  ok(res, { sentTo: to.replace(/^(.).*(@.*)$/, '$1***$2'), note: 'Sent. If it does not arrive, the email provider may only deliver to the account owner until a sending domain is verified.' });
}));

module.exports = router;
