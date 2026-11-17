/**
 * Runs every .sql file in migrations/, in filename order, against the
 * database configured by the standard DB_* env vars (same ones config/db.js
 * uses). Each migration file is expected to be idempotent (IF NOT EXISTS /
 * safe-to-rerun), consistent with migrations/phase2.sql and
 * migrations/phase3_affiliate_supplier_fix.sql.
 *
 * `npm run migrate` already pointed at this file in package.json, but the
 * file itself was missing, so the command silently did nothing useful
 * (MODULE_NOT_FOUND) — this fixes that gap found during the Phase 1 audit.
 *
 * Usage: npm run migrate
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function main() {
  const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT) || 5432,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('No migration files found in migrations/.');
    await pool.end();
    return;
  }

  console.log(`Found ${files.length} migration file(s): ${files.join(', ')}`);

  for (const file of files) {
    const fullPath = path.join(MIGRATIONS_DIR, file);
    const sql = fs.readFileSync(fullPath, 'utf8');
    console.log(`\n--- Running ${file} ---`);
    try {
      const result = await pool.query(sql);
      // pg returns an array of results for multi-statement query() calls;
      // only the last one's rows are meaningful here (e.g. the trailing
      // SELECT '...complete' AS result marker each migration file ends with).
      const last = Array.isArray(result) ? result[result.length - 1] : result;
      if (last && last.rows && last.rows.length) {
        console.log(last.rows[0]);
      }
      console.log(`${file}: OK`);
    } catch (err) {
      console.error(`${file}: FAILED — ${err.message}`);
      await pool.end();
      process.exit(1);
    }
  }

  console.log('\nAll migrations ran successfully.');
  await pool.end();
}

main().catch((err) => {
  console.error('Migration runner crashed:', err);
  process.exit(1);
});
