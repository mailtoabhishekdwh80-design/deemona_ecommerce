// services/sql.js — one query helper for the AI, comparison and recommendation code.
// Works with a pg Pool ({ rows }), a module exporting { pool }, or the
// mysql2-style wrapper in config/db.js ([rows, fields]).
'use strict';
const db = require('../config/db');

const conn = db && (db.query || db.execute) ? db : (db && (db.pool || db.default)) || db;

const toRows = r => {
  if (Array.isArray(r)) return Array.isArray(r[0]) ? r[0] : r;
  return (r && Array.isArray(r.rows)) ? r.rows : [];
};

async function runOnce(sql, params) {
  if (typeof conn.query === 'function') return toRows(await conn.query(sql, params));
  if (typeof conn.execute === 'function') return toRows(await conn.execute(sql, params));
  throw new Error('config/db does not export a usable database pool');
}

// Neon can time out on the first query after waking up: retry once.
async function query(sql, params = []) {
  try {
    return await runOnce(sql, params);
  } catch (e) {
    if (/timeout|terminated|ECONNRESET/i.test(e.message || '')) return runOnce(sql, params);
    throw e;
  }
}

// Flag columns may be boolean or 0/1 numbers after the MySQL migration.
const isTrue = col => `COALESCE(${col}::text, '1') IN ('true', 't', '1')`;

// Whether the Phase 2 specs column exists yet (checked once).
let specsColumn = null;
async function hasSpecs() {
  if (specsColumn === null) {
    const rows = await query(
      `SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'specs'`
    );
    specsColumn = rows.length > 0;
  }
  return specsColumn;
}

module.exports = { query, isTrue, hasSpecs, toRows };
