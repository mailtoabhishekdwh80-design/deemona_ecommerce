// routes/specs.js — admin review of product specifications (AI-extracted specs must be checked before customers rely on them).
//   GET  /api/specs/review?status=ai|check|verified|none&q=&page=   queue
//   GET  /api/specs/:id                                            one product with trust details
//   PUT  /api/specs/:id        { specs }   save corrected specs and mark them verified
//   POST /api/specs/:id/verify                                      confirm the specs as they are
//   POST /api/specs/:id/unverify                                    send back to unverified
'use strict';
const router = require('express').Router();
const { param } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, paginate, validate, authenticate, adminOnly, toInt } = require('../middleware');
const { trustOf, hasStatus } = require('../services/specTrust');

router.use(authenticate, adminOnly);
router.use(wrap(async (req, res, next) => {
  if (!(await hasStatus())) return fail(res, 'Spec verification is not set up yet. Run the latest database migration.', 503);
  next();
}));

const parse = v => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return {}; } } return v && typeof v === 'object' ? v : {}; };
const withTrust = r => { const p = { ...r, specs: parse(r.specs) }; return { ...p, trust: trustOf(p) }; };

// Same cleaning rules as the extraction script: short keys, short string values, at most 30 rows.
function cleanSpecs(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out = {};
  for (const [k, v] of Object.entries(input).slice(0, 30)) {
    const key = String(k).trim().slice(0, 40);
    const val = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim().slice(0, 120) : '';
    if (key && val) out[key] = val;
  }
  return out;
}

router.get('/review', wrap(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const status = req.query.status || 'ai';
  const where = ['1=1']; const params = [];
  if (status === 'verified') where.push("p.specsstatus='verified'");
  else if (status === 'none') where.push("(p.specs IS NULL OR p.specs = '{}'::jsonb)");
  else if (status === 'ai' || status === 'check') where.push("p.specsstatus='ai'");
  if (req.query.q) { params.push(`%${String(req.query.q).slice(0, 80)}%`); where.push(`(p.name ILIKE $${params.length} OR p.brand ILIKE $${params.length})`); }
  const base = `FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE ${where.join(' AND ')}`;
  const counts = (await query("SELECT COUNT(*) FILTER (WHERE specsstatus='ai')::int AS ai, COUNT(*) FILTER (WHERE specsstatus='verified')::int AS verified, COUNT(*) FILTER (WHERE specs IS NULL OR specs='{}'::jsonb)::int AS none FROM products"))[0];
  const cols = 'p.productid, p.name, p.brand, p.description, p.specs, p.specsstatus, c.categoryname';
  let rows, total;
  if (status === 'check') {
    // "Needs checking" is computed (values not found in the product text), so filter everything first, then page.
    const all = (await query(`SELECT ${cols} ${base} ORDER BY p.productid`, params)).map(withTrust).filter(r => r.trust.level === 'check');
    total = all.length;
    rows = all.slice(offset, offset + limit);
  } else {
    rows = (await query(`SELECT ${cols} ${base} ORDER BY p.productid LIMIT ${Number(limit)} OFFSET ${Number(offset)}`, params)).map(withTrust);
    total = (await query(`SELECT COUNT(*)::int AS n ${base}`, params))[0].n;
  }
  rows = rows.map(({ description, ...r }) => r);
  ok(res, { products: rows, counts, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

router.get('/:id', [param('id').isInt()], validate, wrap(async (req, res) => {
  const r = (await query('SELECT p.productid, p.name, p.brand, p.description, p.specs, p.specsstatus, p.specsverifiedat, c.categoryname FROM products p LEFT JOIN categories c ON c.categoryid=p.categoryid WHERE p.productid=?', [toInt(req.params.id)]))[0];
  if (!r) return fail(res, 'Product not found', 404);
  ok(res, withTrust(r));
}));

router.put('/:id', [param('id').isInt()], validate, wrap(async (req, res) => {
  const specs = cleanSpecs(req.body?.specs);
  if (!specs) return fail(res, 'specs must be an object of name/value pairs', 400);
  const upd = await query("UPDATE products SET specs=?::jsonb, specsstatus=?, specsverifiedat=NOW(), specsverifiedby=? WHERE productid=? RETURNING productid",
    [JSON.stringify(specs), Object.keys(specs).length ? 'verified' : null, req.user.id, toInt(req.params.id)]);
  if (!upd.length) return fail(res, 'Product not found', 404);
  ok(res, { message: Object.keys(specs).length ? 'Specs saved and verified' : 'Specs cleared', specs });
}));

router.post('/:id/verify', [param('id').isInt()], validate, wrap(async (req, res) => {
  const upd = await query("UPDATE products SET specsstatus='verified', specsverifiedat=NOW(), specsverifiedby=? WHERE productid=? AND specs IS NOT NULL AND specs <> '{}'::jsonb RETURNING productid",
    [req.user.id, toInt(req.params.id)]);
  if (!upd.length) return fail(res, 'Nothing to verify: this product has no specs', 400);
  ok(res, { message: 'Specs verified' });
}));

router.post('/:id/unverify', [param('id').isInt()], validate, wrap(async (req, res) => {
  const upd = await query("UPDATE products SET specsstatus='ai', specsverifiedat=NULL, specsverifiedby=NULL WHERE productid=? AND specsstatus='verified' RETURNING productid", [toInt(req.params.id)]);
  if (!upd.length) return fail(res, 'Specs were not verified', 400);
  ok(res, { message: 'Specs marked unverified' });
}));

module.exports = router;
