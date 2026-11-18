// services/specTrust.js — how far a product's specifications can be trusted.
//   verified : an admin checked them
//   stated   : AI-extracted and every value can be found in the product's own name/description
//   check    : AI-extracted and at least one value is NOT found in the product text (could be wrong)
//   none     : no specifications
'use strict';
const { query } = require('./sql');

// Common abbreviations are the same word ("60 caps" = "60 capsules"); numbers are never touched.
const UNIT_ALIASES = [
  [/(?<![a-z])(?:caps|capsules?)(?![a-z])/g, 'cap'], [/(?<![a-z])(?:tabs|tablets?)(?![a-z])/g, 'tab'],
  [/(?<![a-z])(?:pcs|pc|pieces?)(?![a-z])/g, 'pc'], [/(?<![a-z])(?:pk|packs?|packets?)(?![a-z])/g, 'pack'],
  [/(?<![a-z])(?:gms?|grams?|grammes?)(?![a-z])/g, 'g'], [/(?<![a-z])(?:kgs?|kilograms?|kilos?)(?![a-z])/g, 'kg'],
  [/(?<![a-z])(?:ltrs?|liters?|litres?|ltr)(?![a-z])/g, 'l'], [/(?<![a-z])(?:mls?|millilit(?:er|re)s?)(?![a-z])/g, 'ml'],
  [/(?<![a-z])(?:mgs?|milligrams?)(?![a-z])/g, 'mg'], [/(?<![a-z])(?:sets?)(?![a-z])/g, 'set'], [/(?<![a-z])(?:cms?|centimet(?:er|re)s?)(?![a-z])/g, 'cm'],
  [/(?<![a-z])(?:ins?|inch(?:es)?)(?![a-z])/g, 'inch'], [/(?<![a-z])(?:hrs?|hours?)(?![a-z])/g, 'hour'],
];
const alias = s => UNIT_ALIASES.reduce((t, [re, to]) => t.replace(re, to), String(s ?? '').toLowerCase());
const norm = s => alias(s).replace(/[,\s]+/g, '');
const nums = s => String(s).match(/\d+(?:\.\d+)?/g) || [];
const words = s => (alias(s).match(/[a-z]{3,}/g) || []);

// Is this spec value written somewhere in the product's own text?
function isGrounded(value, text) {
  const t = norm(text), v = norm(value);
  if (!v) return false;
  if (t.includes(v)) return true;
  const n = nums(value), w = words(value);
  if (!n.length && !w.length) return false;
  const tl = alias(text);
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
