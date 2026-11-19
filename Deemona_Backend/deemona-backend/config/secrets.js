// config/secrets.js — refuse to run in production with missing, default, short or shared signing secrets.
//
// Why: the code has development fallbacks (e.g. 'deemona-refresh-change-me'). If an env var is forgotten in
// production, tokens would be signed with a value that is published in the source code, and anyone could forge
// an admin login. This check turns that silent weakness into a loud failure at start-up.
//
// Production = NODE_ENV=production, or running on Render (Render sets RENDER=true on every service).
// Escape hatch for a real emergency: ALLOW_INSECURE_SECRETS=true downgrades every error to a loud warning.
// Secret values are never printed.
'use strict';

const REQUIRED = ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'SELLER_JWT_SECRET'];
const MIN_LENGTH = 32;
const KNOWN_DEFAULTS = new Set([
  'deemona-change-in-production', 'deemona-access-change-me', 'deemona-refresh-change-me',
  'changeme', 'change-me', 'secret', 'password', 'jwt_secret', 'your-secret-here',
]);

const isProduction = (env = process.env) => env.NODE_ENV === 'production' || !!env.RENDER;

function weakness(value) {
  if (!value) return 'is not set';
  const v = String(value);
  if (KNOWN_DEFAULTS.has(v.toLowerCase())) return 'is a known default value';
  if (/change.?me|change.?in.?production|your.?secret|placeholder/i.test(v)) return 'looks like a placeholder';
  if (v.length < MIN_LENGTH) return `is too short (${v.length} characters; at least ${MIN_LENGTH} are needed)`;
  if (/^(.)\1+$/.test(v)) return 'is one repeated character';
  if (new Set(v).size < 8) return 'has too little variety to be random';
  return null;
}

// Returns { errors: [...], warnings: [...] } without exiting. Pure, so it can be tested.
function check(env = process.env) {
  const errors = [], warnings = [];
  for (const name of REQUIRED) {
    const w = weakness(env[name]);
    if (w) errors.push(`${name} ${w}.`);
  }
  // Each authentication domain must have its own secret, so a leak of one cannot sign tokens for another.
  const set = REQUIRED.filter(n => env[n]);
  for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++)
    if (env[set[i]] === env[set[j]]) errors.push(`${set[i]} and ${set[j]} are identical; each must be a different random value.`);

  if (env.KYC_ENCRYPTION_KEY && !/^[0-9a-fA-F]{64}$/.test(env.KYC_ENCRYPTION_KEY))
    warnings.push('KYC_ENCRYPTION_KEY is set but is not 64 hex characters, so KYC uploads will be refused.');
  if (env.MIGRATION_SECRET)
    warnings.push('MIGRATION_SECRET is set. Delete it from the environment once migrations have been run.');
  if (env.ALLOW_INSECURE_SECRETS === 'true')
    warnings.push('ALLOW_INSECURE_SECRETS=true is set: weak secrets are being accepted. Remove it as soon as the secrets are fixed.');
  return { errors, warnings };
}

// Call once at start-up, before listening. Exits the process on a production error.
function enforce(env = process.env, log = console, exit = process.exit) {
  const prod = isProduction(env);
  const { errors, warnings } = check(env);
  warnings.forEach(w => log.warn(`[security] WARNING: ${w}`));
  if (!errors.length) return { ok: true, production: prod, errors, warnings };
  if (!prod) {
    errors.forEach(e => log.warn(`[security] (development) ${e} A built-in fallback is being used.`));
    return { ok: true, production: false, errors, warnings };
  }
  if (env.ALLOW_INSECURE_SECRETS === 'true') {
    errors.forEach(e => log.error(`[security] INSECURE (allowed by ALLOW_INSECURE_SECRETS): ${e}`));
    return { ok: true, production: true, errors, warnings };
  }
  log.error('[security] Refusing to start: the signing secrets are not safe for production.');
  errors.forEach(e => log.error(`[security]   - ${e}`));
  log.error('[security] Fix: set each of JWT_SECRET, JWT_REFRESH_SECRET and SELLER_JWT_SECRET to a different random value of at least 32 characters, e.g. node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
  exit(1);
  return { ok: false, production: true, errors, warnings };
}

module.exports = { check, enforce, weakness, isProduction, REQUIRED, MIN_LENGTH };
