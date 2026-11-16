// routes/reco.js — Personalised recommendations
//   POST /api/reco/track               { productId, event: view|cart|purchase, sid }
//   GET  /api/reco/recently-viewed?sid=
//   GET  /api/reco/for-you?sid=
//   GET  /api/reco/also-bought/:id
//   GET  /api/reco/similar/:id
'use strict';
const router    = require('express').Router();
const rateLimit = require('express-rate-limit');
const { authenticate } = require('../middleware');
const reco = require('../services/reco');

const optionalAuth = (req, res, next) =>
  req.headers.authorization ? authenticate(req, res, next) : next();

// Anonymous browser id from the frontend (sent as ?sid= or in the body).
const sidOf = req => {
  const s = String(req.query.sid || req.body?.sid || '');
  return /^[A-Za-z0-9-]{8,64}$/.test(s) ? s : null;
};

const trackLimit = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

const send = (res, products) => res.json({ success: true, data: { products } });
const fail = (res, e) => {
  console.error('[reco]', e.message);
  res.status(500).json({ success: false, error: 'Could not load recommendations' });
};

router.post('/track', trackLimit, optionalAuth, async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const sid = sidOf(req);
    await reco.track({ userId, sid, productId: req.body?.productId, event: req.body?.event });
    if (userId && sid) reco.claimSession({ userId, sid }).catch(() => {});
    res.json({ success: true });
  } catch (e) { fail(res, e); }
});

router.get('/recently-viewed', optionalAuth, async (req, res) => {
  try { send(res, await reco.recentlyViewed({ userId: req.user?.id, sid: sidOf(req), limit: req.query.limit })); }
  catch (e) { fail(res, e); }
});

router.get('/for-you', optionalAuth, async (req, res) => {
  try { send(res, await reco.forYou({ userId: req.user?.id, sid: sidOf(req), limit: req.query.limit })); }
  catch (e) { fail(res, e); }
});

router.get('/also-bought/:id', async (req, res) => {
  try { send(res, await reco.alsoBought(req.params.id, req.query.limit)); }
  catch (e) { fail(res, e); }
});

router.get('/similar/:id', async (req, res) => {
  try { send(res, await reco.similar(req.params.id, req.query.limit)); }
  catch (e) { fail(res, e); }
});

module.exports = router;
