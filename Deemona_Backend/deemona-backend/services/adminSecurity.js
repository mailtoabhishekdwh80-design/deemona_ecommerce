// services/adminSecurity.js — admin two-factor sign-in (TOTP + one-time backup codes) and security alert emails.
//
//  * Which roles must use two-factor: ADMIN_2FA_ROLES (default "admin,super_admin"). ADMIN_2FA_ENFORCE=false switches
//    enforcement off (emergency kill-switch); admins who already enabled it are still asked for a code.
//  * A code is accepted once: the 30-second step it belongs to is remembered, so a copied code cannot be replayed.
//  * Backup codes are shown once, stored only as SHA-256 hashes, and each works one time.
//  * The authenticator secret is stored encrypted (see secretBox.js).
'use strict';
const crypto = require('crypto');
const speakeasy = require('speakeasy');
const box = require('./secretBox');
const EmailService = require('./email');

const ADMIN_ROLES = ['admin', 'super_admin', 'manager', 'support'];
const rolesRequiring = () => (process.env.ADMIN_2FA_ROLES || 'admin,super_admin').split(',').map(s => s.trim()).filter(Boolean);
const isEnforced = role => process.env.ADMIN_2FA_ENFORCE !== 'false' && rolesRequiring().includes(role);

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // no 0/O/1/I: easier to read off paper
const normalize = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const hashCode = c => crypto.createHash('sha256').update(normalize(c)).digest('hex');

function newBackupCodes(n = 10) {
  const plain = Array.from({ length: n }, () => {
    const raw = Array.from({ length: 8 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
    return raw.slice(0, 4) + '-' + raw.slice(4);
  });
  return { plain, hashes: plain.map(hashCode) };
}

const secretContext = adminId => `admin2fa:${adminId}`;
const sealSecret = (secret, adminId) => box.seal(secret, secretContext(adminId));
const openSecret = (stored, adminId) => box.open(stored, secretContext(adminId));

// Check a TOTP code against the secret. Returns the accepted step, or null.
function totpStep(secret, token, lastStep) {
  if (!/^\d{6}$/.test(String(token || '').trim())) return null;
  const r = speakeasy.totp.verifyDelta({ secret, encoding: 'base32', token: String(token).trim(), window: 1 });
  if (!r) return null;
  const step = Math.floor(Date.now() / 30000) + r.delta;
  return lastStep != null && step <= Number(lastStep) ? null : step;
}

// Verify the second factor for an admin row (lowercase keys). Returns { ok, method, step?, remainingHashes? }.
function checkSecondFactor(admin, code) {
  const id = admin.adminid;
  const secret = openSecret(admin.twofasecret, id);
  const c = String(code || '').trim();
  if (/^\d{6}$/.test(c)) {
    if (!secret) return { ok: false };
    const step = totpStep(secret, c, admin.twofalaststep);
    return step ? { ok: true, method: 'totp', step } : { ok: false };
  }
  let hashes = [];
  try { hashes = JSON.parse(admin.twofabackup || '[]'); } catch { hashes = []; }
  const h = hashCode(c);
  if (normalize(c).length >= 8 && hashes.includes(h)) return { ok: true, method: 'backup', remainingHashes: hashes.filter(x => x !== h) };
  return { ok: false };
}

// ── alerts (never block or fail a sign-in) ──
const when = () => new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';
function alert(admin, subject, heading, lines) {
  const to = admin.email || admin.Email;
  if (!to) return;
  Promise.resolve().then(() => EmailService.sendSecurityAlert({ to, subject, heading, lines }))
    .catch(e => console.error('[security-alert] could not send:', e.message));
}
const where = req => `From IP ${req.ip || 'unknown'} using ${(req.headers?.['user-agent'] || 'an unknown browser').slice(0, 120)}.`;

const alerts = {
  login: (admin, req, method) => alert(admin, 'New sign-in to the Deemona admin panel', 'Admin sign-in', [
    `Your admin account (${admin.email}) signed in on ${when()}${method === 'backup' ? ' using a backup code' : ''}.`, where(req),
    'If this was not you, change your password now and ask another admin to reset your two-factor setup.']),
  locked: (admin, req, until) => alert(admin, 'Admin account locked after failed sign-ins', 'Account locked', [
    `There were repeated failed sign-in attempts on ${admin.email}. The account is locked until ${new Date(until).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST.`, where(req),
    'If this was not you, someone may be guessing your password: change it as soon as you can sign in.']),
  twofaChanged: (admin, req, what) => alert(admin, 'Two-factor setting changed on your admin account', 'Two-factor change', [
    `Two-factor sign-in was ${what} on ${admin.email} at ${when()}.`, where(req), 'If this was not you, treat the account as compromised.']),
};

module.exports = { ADMIN_ROLES, isEnforced, rolesRequiring, newBackupCodes, hashCode, sealSecret, openSecret, checkSecondFactor, alerts, secretContext };
