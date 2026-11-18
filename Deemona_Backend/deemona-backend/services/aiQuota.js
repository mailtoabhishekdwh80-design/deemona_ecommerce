// services/aiQuota.js — store-wide daily cap on AI calls (AI_DAILY_LIMIT, default 500).
'use strict';
let day = '';
let used = 0;

function takeDailySlot() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  const cap = parseInt(process.env.AI_DAILY_LIMIT || '500', 10);
  if (used >= cap) return false;
  used += 1;
  return true;
}

// Per-visitor daily cap so one customer (or bot) cannot use the whole store budget.
// Signed-in customers: AI_USER_DAILY_LIMIT (default 30). Guests, counted by IP: AI_GUEST_DAILY_LIMIT (default 10).
// Kept in memory: resets on restart, which only ever gives a visitor a fresh allowance.
let perDay = '';
const counts = new Map();
function takeVisitorSlot(key, signedIn) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== perDay) { perDay = today; counts.clear(); }
  const cap = parseInt(process.env[signedIn ? 'AI_USER_DAILY_LIMIT' : 'AI_GUEST_DAILY_LIMIT'] || (signedIn ? '30' : '10'), 10);
  const used = counts.get(key) || 0;
  if (used >= cap) return false;
  counts.set(key, used + 1);
  return true;
}

module.exports = { takeDailySlot, takeVisitorSlot };
