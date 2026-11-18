// routes/ai.js — AI shopping assistant API
//   GET  /api/ai/status  → { enabled }
//   POST /api/ai/chat    → Server-Sent Events: status… then reply (or error), then done
'use strict';
const router    = require('express').Router();
const rateLimit = require('express-rate-limit');
const { authenticate } = require('../middleware');
const { runChat, aiConfigured } = require('../services/aiAssistant');
const { takeDailySlot, takeVisitorSlot } = require('../services/aiQuota');

// 15 messages per minute per visitor
const perVisitor = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many messages. Please wait a minute.' },
});

// Guests can chat; signed-in customers can also use cart actions.
const optionalAuth = (req, res, next) =>
  req.headers.authorization ? authenticate(req, res, next) : next();

router.get('/status', (req, res) => {
  res.json({ success: true, data: { enabled: aiConfigured() } });
});

router.post('/chat', perVisitor, optionalAuth, async (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  let closed = false;
  req.on('close', () => { closed = true; });
  const send = (event, data) => {
    if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    if (!aiConfigured()) {
      send('error', { message: 'The assistant is not set up yet.' });
    } else if (!takeVisitorSlot(req.user?.id ? `u${req.user.id}` : `ip${req.ip}`, Boolean(req.user?.id))) {
      send('error', { message: req.user?.id
        ? 'You have reached today\'s assistant limit. Please try again tomorrow.'
        : 'You have reached today\'s limit for guests. Sign in to keep chatting, or try again tomorrow.' });
    } else if (!takeDailySlot()) {
      send('error', { message: 'The assistant is very busy today. Please try again tomorrow.' });
    } else {
      const reply = await runChat({
        history: req.body?.messages,
        userId: req.user?.id || null,
        lang: req.body?.lang,
        emit: send,
      });
      send('reply', reply);
    }
  } catch (e) {
    console.error('[AI chat]', e.message);
    send('error', {
      message: e.status === 400 ? e.message : 'The assistant hit a problem. Please try again in a moment.',
    });
  }
  send('done', {});
  res.end();
});

module.exports = router;
