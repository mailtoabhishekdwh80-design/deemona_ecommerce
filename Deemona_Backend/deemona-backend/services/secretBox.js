// services/secretBox.js — encrypt small secrets (such as an admin's authenticator secret) for storage.
// AES-256-GCM using KYC_ENCRYPTION_KEY, bound to a context string so a value cannot be moved between rows.
// Stored form: "v1:<iv>:<tag>:<data>" (base64). If no key is configured the value is stored as "plain:<value>"
// instead of failing: an admin must never be locked out of the panel because a key is missing.
'use strict';
const crypto = require('crypto');

const key = () => /^[0-9a-fA-F]{64}$/.test(process.env.KYC_ENCRYPTION_KEY || '') ? Buffer.from(process.env.KYC_ENCRYPTION_KEY, 'hex') : null;

function seal(plain, context) {
  const k = key();
  if (!k) return 'plain:' + plain;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  c.setAAD(Buffer.from(String(context)));
  const data = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), data.toString('base64')].join(':');
}

function open(stored, context) {
  if (!stored) return null;
  if (stored.startsWith('plain:')) return stored.slice(6);
  const [v, iv, tag, data] = stored.split(':');
  if (v !== 'v1') return null;
  const k = key();
  if (!k) return null;                 // encrypted but the key is gone: cannot be read
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64'));
    d.setAAD(Buffer.from(String(context)));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(data, 'base64')), d.final()]).toString('utf8');
  } catch { return null; }
}

module.exports = { seal, open };
