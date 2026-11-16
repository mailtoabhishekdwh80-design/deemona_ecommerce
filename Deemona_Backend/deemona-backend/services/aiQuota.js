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

module.exports = { takeDailySlot };
