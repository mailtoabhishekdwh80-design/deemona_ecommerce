// services/specTrust.js — how far a product's specifications can be trusted.
//   verified : an admin checked them
//   stated   : AI-extracted and every value can be found in the product's own name/description
//   check    : AI-extracted and at least one value is NOT found in the product text (could be wrong)
//   none     : no specifications
'use strict';
const { query } = require('./sql');

const norm = s => String(s ?? '').toLowerCase().replace(/[,\s]+/g, '');
const nums = s => String(s).match(/\d+(?:\.\d+)?/g) || [];
const words = s => (String(s).toLowerCase().match(/[a-z]{3,}/g) || []);

// Is this spec value written somewhere in the product's own text?
function isGrounded(value, text) {
  const t = norm(text), v = norm(value);
  if (!v) return false;
  if (t.includes(v)) return true;
  const n = nums(value), w = words(value);
  if (!n.length && !w.length) return false;
  const tl = String(text).toLowerCase();
  return n.every(x => t.includes(x)) && w.every(x => tl.includes(x));
}

function trustOf(product) {
  const specs = product.specs && typeof product.specs === 'object' ? product.specs : {};
  const keys = Object.keys(specs);
  if (!keys.length) return { level: 'none', label: 'No specifications', ungrounded: [] };
  if (product.specsstatus === 'verified') return { level: 'verified', label: 'Verified by Deemona', ungrounded: [] };
  const text = `${product.name || ''} ${product.description || ''}`;
  const ungrounded = keys.filter(k => !isGrounded(specs[k], text));
  return ungrounded.length
    ? { level: 'check', label: 'Some details not confirmed', ungrounded }
    : { level: 'stated', label: 'From the product listing', ungrounded: [] };
}

// The column only exists after phase9d; before that everything keeps working without it.
let has = false;
async function hasStatus() {
  if (has) return true;
  const r = await query("SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='specsstatus'");
  has = r.length > 0;
  return has;
}

module.exports = { trustOf, isGrounded, hasStatus };
