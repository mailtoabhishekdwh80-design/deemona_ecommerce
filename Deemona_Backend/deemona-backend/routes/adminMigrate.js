// routes/adminMigrate.js
//
// One-time-use migration runner, added because Render's free tier has no
// Shell access, so `npm run migrate` (scripts/migrate.js) can't be typed
// in directly against the production database the way it could on a paid
// plan. This exposes the same logic over HTTPS instead, gated by a secret
// set only as a Render environment variable (never in this codebase, never
// in chat) — not by admin JWT, so no login step is needed to use it.
//
// Safe to leave deployed indefinitely in principle (every migrations/*.sql
// file is idempotent — rerunning does nothing destructive), but the
// recommended move once the migration has been confirmed applied is to
// unset MIGRATION_SECRET in Render (which makes this route 503 on every
// call) or remove this file and its server.js mount in a follow-up commit.
'use strict';
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

router.post('/run-migrations', async (req, res) => {
  const configuredSecret = process.env.MIGRATION_SECRET;
  if (!configuredSecret) {
    return res.status(503).json({ success: false, message: 'MIGRATION_SECRET is not set on this environment — this endpoint is disabled until it is.' });
  }
  const providedSecret = req.get('X-Migration-Secret');
  if (!providedSecret || providedSecret !== configuredSecret) {
    return res.status(403).json({ success: false, message: 'Invalid or missing X-Migration-Secret header.' });
  }

  const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT) || 5432,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  const results = [];
  try {
    const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      try {
        const result = await pool.query(sql);
        const last = Array.isArray(result) ? result[result.length - 1] : result;
        results.push({ file, status: 'OK', detail: last?.rows?.[0] || null });
      } catch (err) {
        results.push({ file, status: 'FAILED', error: err.message });
        break; // stop on first failure, same as scripts/migrate.js
      }
    }
    const allOk = results.every((r) => r.status === 'OK');
    res.status(allOk ? 200 : 500).json({ success: allOk, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  } finally {
    await pool.end();
  }
});

module.exports = router;
