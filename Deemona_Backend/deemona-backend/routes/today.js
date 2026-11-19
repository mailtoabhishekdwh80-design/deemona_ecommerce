// routes/today.js — "Needs you": everything waiting for an admin decision, gathered in one place (read-only).
//   GET  /api/admin/today              the queue, with the facts and a suggestion for each item
//   POST /api/admin/today/send-digest  email the morning summary now (to DIGEST_EMAIL or SECURITY_ALERT_EMAIL)
'use strict';
const router = require('express').Router();
const { ok, fail, wrap, authenticate, adminOnly } = require('../middleware');
const auto = require('../services/adminAuto');

router.use(authenticate, adminOnly);
router.get('/', wrap(async (req, res) => ok(res, await auto.queue())));
router.post('/send-digest', wrap(async (req, res) => {
  const r = await auto.sendDigest();
  if (!r.sent) return fail(res, 'No email address is set. Add DIGEST_EMAIL or SECURITY_ALERT_EMAIL on Render.', 409);
  ok(res, { message: 'Summary sent.' });
}));
module.exports = router;
