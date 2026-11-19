// routes/sellers.js — Seller marketplace foundation (Slice 1)
//
//   Seller-facing : /api/sellers/...         (register, login, KYC, products, ledger)
//   Admin-facing  : /api/sellers/admin/...   (review, approve, commission, settlements)
//
// Safety design:
//  * Entire module is OFF unless FEATURE_SELLERS=true (404 otherwise).
//  * Seller JWTs are signed with a DIFFERENT secret from customer/admin
//    tokens, so a seller token is rejected by every existing route's
//    authenticate() — a seller id can never be mistaken for a customer id.
//  * Seller listings never go live without admin approval; approval creates
//    a normal products row, so the existing storefront needs no changes.
//  * Commission has no built-in default rate (see commission_rules).
//  * No raw bank account numbers or card data are stored.
'use strict';
const router = require('express').Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { body, param, query: q } = require('express-validator');
const { query } = require('../services/sql');
const { ok, fail, wrap, validate, authenticate, adminOnly, limiters, toInt, paginate } = require('../middleware');
const audit = require('../services/audit');
const files = require('../services/fileStore');

const SELLER_SECRET = process.env.SELLER_JWT_SECRET || ((process.env.JWT_SECRET || 'deemona-change-in-production') + ':seller');
const SELLER_TTL = process.env.SELLER_JWT_TTL || '12h';
const HOLD_DAYS = Math.max(0, parseInt(process.env.SELLER_PAYOUT_HOLD_DAYS || '0', 10) || 0);

// ── Feature flag ────────────────────────────────────────────
router.use((req, res, next) => {
  if (process.env.FEATURE_SELLERS !== 'true') return res.status(404).json({ success: false, error: 'Not found' });
  next();
});

// ── Helpers ─────────────────────────────────────────────────
const one = async (sql, params) => (await query(sql, params))[0];
const mask = v => (v ? '*'.repeat(Math.max(0, v.length - 4)) + v.slice(-4) : null);
const publicSeller = (s, { full = false } = {}) => {
  if (!s) return s;
  const { passwordhash, ...rest } = s;
  if (!full) { rest.pannumber = mask(rest.pannumber); rest.gstnumber = mask(rest.gstnumber); }
  return rest;
};

const authenticateSeller = wrap(async (req, res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return fail(res, 'Bearer token required', 401);
  let payload;
  try { payload = jwt.verify(h.slice(7), SELLER_SECRET); } catch { return fail(res, 'Invalid or expired token', 401); }
  if (payload.role !== 'seller') return fail(res, 'Seller access required', 403);
  const seller = await one('SELECT * FROM sellers WHERE sellerid=$1', [payload.id]);
  if (!seller) return fail(res, 'Seller not found', 401);
  if (seller.status === 'rejected' || seller.status === 'suspended') return fail(res, `Seller account is ${seller.status}`, 403);
  req.seller = seller;
  next();
});
const activeSeller = (req, res, next) =>
  req.seller.status === 'active' ? next() : fail(res, 'Seller account must be approved (active) before listing products', 403);

// Finance-sensitive admin actions need a full admin, not support/manager.
const financeAdmin = (req, res, next) =>
  ['admin', 'super_admin'].includes(req.user?.role) ? next() : fail(res, 'Admin or super_admin required', 403);

const REQUIRED_KYC = ['pan', 'bank_proof'];          // plus one of the business docs below
const BUSINESS_DOCS = ['gst_certificate', 'business_registration'];

async function kycComplete(sellerid, onlyApproved) {
  const rows = await query(
    `SELECT doctype FROM seller_kyc_documents WHERE sellerid=$1 AND status ${onlyApproved ? "= 'approved'" : "<> 'rejected'"}`, [sellerid]);
  const have = new Set(rows.map(r => r.doctype));
  return REQUIRED_KYC.every(t => have.has(t)) && BUSINESS_DOCS.some(t => have.has(t));
}

// ═══════════════ SELLER: ACCOUNT ═══════════════

router.post('/register', limiters.auth,
  [body('businessName').trim().notEmpty(), body('contactName').trim().notEmpty(),
   body('email').isEmail().normalizeEmail(), body('password').isLength({ min: 10 }).withMessage('Password must be at least 10 characters'),
   body('phone').optional().trim().isLength({ max: 20 })], validate,
  wrap(async (req, res) => {
    const { businessName, contactName, email, password, phone } = req.body;
    if (await one('SELECT 1 AS x FROM sellers WHERE email=$1', [email])) return fail(res, 'An account with this email already exists', 409);
    const hash = await bcrypt.hash(password, 12);
    const s = await one(
      `INSERT INTO sellers(businessname,contactname,email,phone,passwordhash) VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [businessName, contactName, email, phone || null, hash]);
    ok(res, { seller: publicSeller(s), message: 'Registered. Submit KYC documents to start review.' }, 201);
  }));

router.post('/login', limiters.auth,
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()], validate,
  wrap(async (req, res) => {
    const s = await one('SELECT * FROM sellers WHERE email=$1', [req.body.email]);
    const good = s && await bcrypt.compare(req.body.password, s.passwordhash);
    if (!good) return fail(res, 'Invalid email or password', 401);
    if (['rejected', 'suspended'].includes(s.status)) return fail(res, `Seller account is ${s.status}`, 403);
    const token = jwt.sign({ id: s.sellerid, email: s.email, role: 'seller', jti: crypto.randomUUID() }, SELLER_SECRET, { expiresIn: SELLER_TTL });
    ok(res, { token, seller: publicSeller(s) });
  }));

router.get('/me', authenticateSeller, (req, res) => ok(res, publicSeller(req.seller)));

router.put('/me/profile', authenticateSeller,
  [body('phone').optional().trim(), body('gstNumber').optional().trim().isLength({ max: 20 }), body('panNumber').optional().trim().isLength({ max: 20 }),
   body('ifsc').optional().trim().isLength({ max: 15 }), body('bankAccountLast4').optional().matches(/^\d{4}$/),
   body('pincode').optional().trim().isLength({ max: 10 })], validate,
  wrap(async (req, res) => {
    const b = req.body;
    const s = await one(
      `UPDATE sellers SET phone=COALESCE($1,phone), gstnumber=COALESCE($2,gstnumber), pannumber=COALESCE($3,pannumber),
         address=COALESCE($4,address), city=COALESCE($5,city), state=COALESCE($6,state), pincode=COALESCE($7,pincode),
         beneficiaryname=COALESCE($8,beneficiaryname), bankaccountlast4=COALESCE($9,bankaccountlast4), ifsc=COALESCE($10,ifsc),
         updatedat=NOW() WHERE sellerid=$11 RETURNING *`,
      [b.phone ?? null, b.gstNumber ?? null, b.panNumber ?? null, b.address ?? null, b.city ?? null, b.state ?? null,
       b.pincode ?? null, b.beneficiaryName ?? null, b.bankAccountLast4 ?? null, b.ifsc ?? null, req.seller.sellerid]);
    ok(res, publicSeller(s));
  }));

// ═══════════════ SELLER: KYC ═══════════════

router.post('/me/kyc', authenticateSeller,
  [body('docType').isIn(['pan', 'gst_certificate', 'business_registration', 'bank_proof', 'address_proof', 'brand_authorization']),
   body('docUrl').isURL({ protocols: ['https'], require_protocol: true })], validate,
  wrap(async (req, res) => {
    if (process.env.KYC_ALLOW_LINKS === 'false') return fail(res, 'Please upload the document file instead of a link', 410);
    const d = await one('INSERT INTO seller_kyc_documents(sellerid,doctype,docurl) VALUES($1,$2,$3) RETURNING *',
      [req.seller.sellerid, req.body.docType, req.body.docUrl]);
    if (req.seller.status === 'pending' && await kycComplete(req.seller.sellerid, false)) {
      await query("UPDATE sellers SET status='under_review', updatedat=NOW() WHERE sellerid=$1 AND status='pending'", [req.seller.sellerid]);
    }
    ok(res, d, 201);
  }));

router.get('/me/kyc', authenticateSeller, wrap(async (req, res) =>
  ok(res, await query('SELECT docid,doctype,docurl,(fileid IS NOT NULL) AS hasfile,status,reviewnote,createdat FROM seller_kyc_documents WHERE sellerid=$1 ORDER BY createdat DESC', [req.seller.sellerid]))));

// Upload a KYC document as a file (stored encrypted and private). This replaces pasting links.
router.post('/me/kyc/upload', limiters.write, authenticateSeller, files.receiveSafe('kyc'),
  [body('docType').isIn(['pan', 'gst_certificate', 'business_registration', 'bank_proof', 'address_proof', 'brand_authorization'])], validate,
  wrap(async (req, res) => {
    // At most 3 live (not rejected) uploads per document type, so a seller cannot fill the database.
    const live = (await one("SELECT COUNT(*)::int AS n FROM seller_kyc_documents WHERE sellerid=$1 AND doctype=$2 AND status <> 'rejected'", [req.seller.sellerid, req.body.docType])).n;
    if (live >= 3) return fail(res, 'You already have 3 documents of this type under review. Wait for a decision before adding more.', 409);
    let saved;
    try { saved = await files.save({ kind: 'kyc', ownertype: 'seller', ownerid: req.seller.sellerid, file: req.file }); }
    catch (e) { return fail(res, e.message, e.status || 500); }
    const d = await one('INSERT INTO seller_kyc_documents(sellerid,doctype,docurl,fileid) VALUES($1,$2,$3,$4) RETURNING docid,doctype,status,createdat',
      [req.seller.sellerid, req.body.docType, `private-file:${saved.fileid}`, saved.fileid]);
    if (req.seller.status === 'pending' && await kycComplete(req.seller.sellerid, false)) {
      await query("UPDATE sellers SET status='under_review', updatedat=NOW() WHERE sellerid=$1 AND status='pending'", [req.seller.sellerid]);
    }
    ok(res, d, 201);
  }));

// A seller can open only their own documents.
router.get('/me/kyc/:docId/file', authenticateSeller, [param('docId').isInt()], validate, wrap(async (req, res) => {
  const d = await one('SELECT fileid FROM seller_kyc_documents WHERE docid=$1 AND sellerid=$2 AND fileid IS NOT NULL', [toInt(req.params.docId), req.seller.sellerid]);
  const f = d && await files.load(d.fileid);
  if (!f) return fail(res, 'Document not found', 404);
  files.logAccess(d.fileid, 'seller', req.seller.sellerid, req.ip);
  files.sendFile(res, f, { download: true });
}));

// Product image for a seller listing (public once used, like any product image).
router.post('/me/product-image', limiters.write, authenticateSeller, files.receiveSafe('product_image'), wrap(async (req, res) => {
  try {
    const saved = await files.save({ kind: 'product_image', ownertype: 'seller', ownerid: req.seller.sellerid, file: req.file });
    ok(res, { fileid: saved.fileid, url: require('./files').imageUrl(req, saved.fileid), sizebytes: saved.sizebytes }, 201);
  } catch (e) { fail(res, e.message, e.status || 500); }
}));

// ═══════════════ SELLER: PRODUCT ONBOARDING ═══════════════
// Policy: drafts/rejected listings are editable; once approved the price is
// fixed by the approval (changing it requires a new listing) and only stock
// may be updated, so a seller cannot bypass review by editing live prices.

const productRules = [
  body('name').trim().notEmpty(), body('price').isFloat({ gt: 0 }), body('mrp').optional({ nullable: true }).isFloat({ gt: 0 }),
  body('stockQuantity').optional().isInt({ min: 0 }), body('categoryId').optional({ nullable: true }).isInt(),
  body('imageUrls').optional().isArray({ max: 10 }),
];

router.post('/me/products', authenticateSeller, activeSeller, productRules, validate, wrap(async (req, res) => {
  const b = req.body;
  if (b.mrp && parseFloat(b.mrp) < parseFloat(b.price)) return fail(res, 'MRP cannot be lower than price', 422);
  try {
    const p = await one(
      `INSERT INTO seller_products(sellerid,name,description,sku,brand,categoryid,price,mrp,stockquantity,imageurls)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [req.seller.sellerid, b.name, b.description || null, b.sku || null, b.brand || null, b.categoryId || null,
       b.price, b.mrp || null, b.stockQuantity || 0, JSON.stringify(b.imageUrls || [])]);
    ok(res, p, 201);
  } catch (e) { if (/unique/i.test(e.message)) return fail(res, 'You already have a listing with this SKU', 409); throw e; }
}));

router.get('/me/products', authenticateSeller, wrap(async (req, res) => {
  const { limit, offset } = paginate(req.query);
  ok(res, await query('SELECT * FROM seller_products WHERE sellerid=$1 ORDER BY createdat DESC LIMIT $2 OFFSET $3', [req.seller.sellerid, limit, offset]));
}));

router.put('/me/products/:id', authenticateSeller, activeSeller, [param('id').isInt(), ...productRules], validate, wrap(async (req, res) => {
  const cur = await one('SELECT * FROM seller_products WHERE sellerproductid=$1 AND sellerid=$2', [toInt(req.params.id), req.seller.sellerid]);
  if (!cur) return fail(res, 'Listing not found', 404);
  if (!['draft', 'rejected'].includes(cur.approvalstatus)) return fail(res, 'Only draft or rejected listings can be edited', 409);
  const b = req.body;
  const p = await one(
    `UPDATE seller_products SET name=$1,description=$2,sku=$3,brand=$4,categoryid=$5,price=$6,mrp=$7,stockquantity=$8,imageurls=$9,
       approvalstatus='draft',rejectionreason=NULL,updatedat=NOW() WHERE sellerproductid=$10 RETURNING *`,
    [b.name, b.description || null, b.sku || null, b.brand || null, b.categoryId || null, b.price, b.mrp || null,
     b.stockQuantity || 0, JSON.stringify(b.imageUrls || []), cur.sellerproductid]);
  ok(res, p);
}));

router.post('/me/products/:id/submit', authenticateSeller, activeSeller, [param('id').isInt()], validate, wrap(async (req, res) => {
  const p = await one(
    `UPDATE seller_products SET approvalstatus='pending',updatedat=NOW()
     WHERE sellerproductid=$1 AND sellerid=$2 AND approvalstatus IN ('draft','rejected') AND categoryid IS NOT NULL RETURNING *`,
    [toInt(req.params.id), req.seller.sellerid]);
  if (!p) return fail(res, 'Listing not found, not in draft/rejected state, or missing a category', 409);
  ok(res, p);
}));

router.patch('/me/products/:id/stock', authenticateSeller, activeSeller,
  [param('id').isInt(), body('stockQuantity').isInt({ min: 0 })], validate, wrap(async (req, res) => {
    const p = await one('UPDATE seller_products SET stockquantity=$1,updatedat=NOW() WHERE sellerproductid=$2 AND sellerid=$3 RETURNING *',
      [toInt(req.body.stockQuantity), toInt(req.params.id), req.seller.sellerid]);
    if (!p) return fail(res, 'Listing not found', 404);
    if (p.productid) await query('UPDATE products SET stockquantity=$1,updatedat=NOW() WHERE productid=$2 AND sellerid=$3', [p.stockquantity, p.productid, req.seller.sellerid]);
    ok(res, p);
  }));

// ═══════════════ SELLER: MONEY & ORDERS (read-only) ═══════════════

router.get('/me/orders', authenticateSeller, wrap(async (req, res) => {
  const { limit, offset } = paginate(req.query);
  // Deliberately excludes customer name/address: fulfilment stays with Deemona's shipping flow in this slice.
  ok(res, await query(
    `SELECT oi.orderitemid, oi.orderid, oi.productid, p.name, oi.quantity, oi.unitprice, oi.fulfillmentstatus, o.status AS orderstatus, o.orderdate
     FROM orderitems oi JOIN products p ON p.productid=oi.productid JOIN orders o ON o.orderid=oi.orderid
     WHERE p.sellerid=$1 ORDER BY o.orderdate DESC LIMIT $2 OFFSET $3`, [req.seller.sellerid, limit, offset]));
}));

// Returns on this seller's own items. No customer name, address or contact details are exposed.
router.get('/me/returns', authenticateSeller, wrap(async (req, res) => {
  const rows = await query(
    `SELECT rr.returnid, rr.orderid, rr.reason, rr.description, rr.status, rr.decisionnote, rr.createdat, rr.updatedat,
            (SELECT COALESCE(json_agg(json_build_object('name', p.name, 'quantity', ri.quantity, 'amount', ri.itemamount)), '[]'::json)
               FROM return_items ri JOIN products p ON p.productid=ri.productid WHERE ri.returnid=rr.returnid AND p.sellerid=$1) AS items
     FROM return_requests rr
     WHERE EXISTS (SELECT 1 FROM return_items ri JOIN products p ON p.productid=ri.productid WHERE ri.returnid=rr.returnid AND p.sellerid=$1)
     ORDER BY rr.createdat DESC LIMIT 100`, [req.seller.sellerid]);
  const ids = rows.map(r => r.returnid);
  const events = ids.length ? await query(
    `SELECT returnid, actortype, kind, status, message, createdat FROM return_events WHERE returnid = ANY($1::int[]) ORDER BY createdat, eventid`, [ids]) : [];
  ok(res, rows.map(r => ({ ...r, events: events.filter(e => e.returnid === r.returnid) })));
}));

router.post('/me/returns/:id/messages', authenticateSeller, [param('id').isInt(), body('message').trim().isLength({ min: 1, max: 2000 })], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const mine = await one(
    `SELECT 1 AS x FROM return_items ri JOIN products p ON p.productid=ri.productid WHERE ri.returnid=$1 AND p.sellerid=$2 LIMIT 1`, [id, req.seller.sellerid]);
  if (!mine) return fail(res, 'Return request not found', 404);
  await query(`INSERT INTO return_events(returnid,actortype,actorid,kind,message) VALUES($1,'seller',$2,'message',$3)`, [id, req.seller.sellerid, req.body.message]);
  ok(res, { message: 'Sent' }, 201);
}));

router.get('/me/ledger', authenticateSeller, wrap(async (req, res) => {
  const { limit, offset } = paginate(req.query);
  ok(res, await query('SELECT * FROM seller_ledger WHERE sellerid=$1 ORDER BY createdat DESC LIMIT $2 OFFSET $3', [req.seller.sellerid, limit, offset]));
}));

router.get('/me/settlements', authenticateSeller, wrap(async (req, res) =>
  ok(res, await query('SELECT * FROM seller_settlements WHERE sellerid=$1 ORDER BY createdat DESC', [req.seller.sellerid]))));

router.get('/me/dashboard', authenticateSeller, wrap(async (req, res) => {
  const id = req.seller.sellerid;
  const [listings, money] = await Promise.all([
    query('SELECT approvalstatus, COUNT(*)::int AS n FROM seller_products WHERE sellerid=$1 GROUP BY approvalstatus', [id]),
    query(`SELECT status, COUNT(*)::int AS entries, COALESCE(SUM(grossamount),0) AS gross,
                  COALESCE(SUM(commissionamount),0) AS commission, COALESCE(SUM(sellernet),0) AS net
           FROM seller_ledger WHERE sellerid=$1 GROUP BY status`, [id]),
  ]);
  ok(res, { status: req.seller.status, listings, earnings: money });
}));

// ═══════════════ ADMIN: SELLER REVIEW ═══════════════

router.get('/admin/sellers', authenticate, adminOnly, wrap(async (req, res) => {
  const { limit, offset } = paginate(req.query);
  const status = req.query.status || null;
  ok(res, (await query(
    `SELECT * FROM sellers WHERE ($1::text IS NULL OR status=$1) ORDER BY createdat DESC LIMIT $2 OFFSET $3`, [status, limit, offset]))
    .map(s => publicSeller(s, { full: true })));
}));

router.get('/admin/sellers/:id', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const s = await one('SELECT * FROM sellers WHERE sellerid=$1', [toInt(req.params.id)]);
  if (!s) return fail(res, 'Seller not found', 404);
  const docs = await query('SELECT docid,sellerid,doctype,docurl,(fileid IS NOT NULL) AS hasfile,status,reviewnote,reviewedby,reviewedat,createdat FROM seller_kyc_documents WHERE sellerid=$1 ORDER BY createdat', [s.sellerid]);
  ok(res, { seller: publicSeller(s, { full: true }), kycDocuments: docs });
}));

// Admin: open a seller's KYC file. Admin/super_admin only, never cached, and every view is logged.
router.get('/admin/kyc/:docId/file', authenticate, financeAdmin, [param('docId').isInt()], validate, wrap(async (req, res) => {
  const d = await one('SELECT fileid FROM seller_kyc_documents WHERE docid=$1 AND fileid IS NOT NULL', [toInt(req.params.docId)]);
  const f = d && await files.load(d.fileid);
  if (!f) return fail(res, 'Document file not found', 404);
  files.logAccess(d.fileid, 'admin', req.user.id, req.ip);
  files.sendFile(res, f, { download: false });
}));

router.post('/admin/sellers/:id/kyc/:docId', authenticate, adminOnly,
  [param('id').isInt(), param('docId').isInt(), body('decision').isIn(['approved', 'rejected']), body('note').optional().trim()], validate,
  wrap(async (req, res) => {
    const d = await one(
      `UPDATE seller_kyc_documents SET status=$1,reviewnote=$2,reviewedby=$3,reviewedat=NOW() WHERE docid=$4 AND sellerid=$5 RETURNING *`,
      [req.body.decision, req.body.note || null, req.user.id, toInt(req.params.docId), toInt(req.params.id)]);
    if (!d) return fail(res, 'Document not found', 404);
    ok(res, d);
  }));

router.post('/admin/sellers/:id/status', authenticate, financeAdmin,
  [param('id').isInt(), body('status').isIn(['active', 'suspended', 'rejected', 'under_review']), body('reason').optional().trim()], validate,
  wrap(async (req, res) => {
    const id = toInt(req.params.id), { status, reason } = req.body;
    if (status === 'active' && !(await kycComplete(id, true)))
      return fail(res, 'Cannot activate: need approved PAN, bank proof and a GST certificate or business registration', 409);
    const s = await one('UPDATE sellers SET status=$1,statusreason=$2,updatedat=NOW() WHERE sellerid=$3 RETURNING *', [status, reason || null, id]);
    if (!s) return fail(res, 'Seller not found', 404);
    if (['suspended', 'rejected'].includes(status)) {
      await query('UPDATE products SET isactive=false,updatedat=NOW() WHERE sellerid=$1', [id]);       // hide listings immediately
    } else if (status === 'active') {
      await query(`UPDATE products SET isactive=true,updatedat=NOW() WHERE sellerid=$1 AND productid IN
                   (SELECT productid FROM seller_products WHERE sellerid=$1 AND approvalstatus='approved')`, [id]);
    }
    ok(res, publicSeller(s, { full: true }));
  }));

// ═══════════════ ADMIN: LISTING APPROVAL ═══════════════

router.get('/admin/products', authenticate, adminOnly, wrap(async (req, res) => {
  const { limit, offset } = paginate(req.query);
  ok(res, await query(
    `SELECT sp.*, s.businessname FROM seller_products sp JOIN sellers s ON s.sellerid=sp.sellerid
     WHERE sp.approvalstatus=$1 ORDER BY sp.updatedat LIMIT $2 OFFSET $3`, [req.query.status || 'pending', limit, offset]));
}));

router.post('/admin/products/:id/approve', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const sp = await one(
    `SELECT sp.*, s.status AS sellerstatus FROM seller_products sp JOIN sellers s ON s.sellerid=sp.sellerid WHERE sp.sellerproductid=$1`,
    [toInt(req.params.id)]);
  if (!sp) return fail(res, 'Listing not found', 404);
  if (sp.approvalstatus !== 'pending') return fail(res, `Listing is ${sp.approvalstatus}, not pending`, 409);
  if (sp.sellerstatus !== 'active') return fail(res, 'Seller is not active', 409);
  const sku = `S${sp.sellerid}-${sp.sku || sp.sellerproductid}`;
  const prod = await one(
    `INSERT INTO products(name,description,sku,brand,categoryid,price,mrp,stockquantity,imageurls,sellerid,isactive,showpublicly)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true,true) RETURNING productid`,
    [sp.name, sp.description, sku, sp.brand, sp.categoryid, sp.price, sp.mrp || sp.price, sp.stockquantity, sp.imageurls, sp.sellerid]);
  const upd = await one(`UPDATE seller_products SET approvalstatus='approved',productid=$1,rejectionreason=NULL,updatedat=NOW()
                         WHERE sellerproductid=$2 RETURNING *`, [prod.productid, sp.sellerproductid]);
  ok(res, upd);
}));

router.post('/admin/products/:id/reject', authenticate, adminOnly,
  [param('id').isInt(), body('reason').trim().notEmpty()], validate, wrap(async (req, res) => {
    const p = await one(`UPDATE seller_products SET approvalstatus='rejected',rejectionreason=$1,updatedat=NOW()
                         WHERE sellerproductid=$2 AND approvalstatus='pending' RETURNING *`, [req.body.reason, toInt(req.params.id)]);
    if (!p) return fail(res, 'Pending listing not found', 404);
    ok(res, p);
  }));

// ═══════════════ ADMIN: COMMISSION ═══════════════

router.get('/admin/commission-rules', authenticate, adminOnly, wrap(async (req, res) =>
  ok(res, await query('SELECT * FROM commission_rules WHERE active ORDER BY ruleid'))));

router.post('/admin/commission-rules', authenticate, financeAdmin,
  [body('ratePercent').isFloat({ min: 0, max: 100 }), body('categoryId').optional({ nullable: true }).isInt(), body('sellerId').optional({ nullable: true }).isInt()],
  validate, wrap(async (req, res) => {
    const { ratePercent, categoryId, sellerId } = req.body;
    // One active rule per (category, seller) scope: retire the previous one.
    await query(`UPDATE commission_rules SET active=false WHERE active AND categoryid IS NOT DISTINCT FROM $1 AND sellerid IS NOT DISTINCT FROM $2`,
      [categoryId ?? null, sellerId ?? null]);
    const rule = await one('INSERT INTO commission_rules(categoryid,sellerid,ratepercent) VALUES($1,$2,$3) RETURNING *',
      [categoryId ?? null, sellerId ?? null, ratePercent]);
    await audit.record(req, { action: 'commission.rule_set', entityType: 'commission_rule', entityId: rule.ruleid, after: { ratePercent: Number(ratePercent), categoryId: categoryId ?? null, sellerId: sellerId ?? null } });
    ok(res, rule, 201);
  }));

// Which rate would apply to this seller/category right now (seller rule > category rule > platform default)?
router.get('/admin/commission-rules/effective', authenticate, adminOnly, wrap(async (req, res) => {
  const cat = req.query.categoryId ? parseInt(req.query.categoryId, 10) : null;
  const sel = req.query.sellerId ? parseInt(req.query.sellerId, 10) : null;
  const rate = await resolveRate(Number.isInteger(sel) ? sel : null, Number.isInteger(cat) ? cat : null);
  ok(res, { categoryId: cat, sellerId: sel, ratePercent: rate, note: rate === null ? 'No rule applies: earnings would be recorded as unrated.' : undefined });
}));

// Stop using a rule. The platform-wide default cannot be removed (change it instead), or new earnings would have no rate.
router.delete('/admin/commission-rules/:id', authenticate, financeAdmin, [param('id').isInt()], validate, wrap(async (req, res) => {
  const rule = await one('SELECT ruleid, categoryid, sellerid FROM commission_rules WHERE ruleid=$1 AND active', [parseInt(req.params.id, 10)]);
  if (!rule) return fail(res, 'Rule not found', 404);
  if (rule.categoryid === null && rule.sellerid === null) return fail(res, 'The platform default rule cannot be removed. Set a new default rate instead.', 400);
  await query('UPDATE commission_rules SET active=false WHERE ruleid=$1', [rule.ruleid]);
  await audit.record(req, { action: 'commission.rule_removed', entityType: 'commission_rule', entityId: rule.ruleid, before: { categoryId: rule.categoryid, sellerId: rule.sellerid } });
  ok(res, { message: 'Rule removed. Future earnings use the next rule that applies.' });
}));

async function resolveRate(sellerid, categoryid) {
  const r = await one(
    `SELECT ratepercent FROM commission_rules WHERE active AND (sellerid=$1 OR sellerid IS NULL) AND (categoryid=$2 OR categoryid IS NULL)
     ORDER BY (sellerid IS NOT NULL) DESC, (categoryid IS NOT NULL) DESC LIMIT 1`, [sellerid, categoryid]);
  return r ? parseFloat(r.ratepercent) : null;
}

// ═══════════════ ADMIN: LEDGER ACCRUAL ═══════════════
// Idempotent. Run on demand (or from a cron later). Posts one ledger row per
// delivered seller order item, reverses unsettled rows for returned /
// cancelled / refunded orders, and reports settled rows needing a clawback.
router.post('/admin/ledger/accrue', authenticate, financeAdmin, wrap(async (req, res) => {
  const items = await query(
    `SELECT oi.orderitemid, oi.orderid, oi.productid, oi.quantity, oi.unitprice, p.sellerid, p.categoryid
     FROM orderitems oi JOIN orders o ON o.orderid=oi.orderid JOIN products p ON p.productid=oi.productid
     WHERE p.sellerid IS NOT NULL
       AND (o.status='delivered' OR EXISTS (SELECT 1 FROM shipping s WHERE s.orderid=o.orderid AND s.shippingstatus='delivered'))
       AND COALESCE(oi.fulfillmentstatus,'') NOT IN ('returned','cancelled')
       AND o.status NOT IN ('returned','refunded','cancelled')
       AND o.updatedat <= NOW() - ($1 * INTERVAL '1 day')
       AND NOT EXISTS (SELECT 1 FROM seller_ledger l WHERE l.orderitemid=oi.orderitemid)`, [HOLD_DAYS]);
  let posted = 0, unrated = 0;
  for (const it of items) {
    const gross = Math.round(parseFloat(it.unitprice) * it.quantity * 100) / 100;
    const rate = await resolveRate(it.sellerid, it.categoryid);
    const commission = rate === null ? 0 : Math.round(gross * rate) / 100;
    const r = await query(
      `INSERT INTO seller_ledger(sellerid,orderid,orderitemid,productid,grossamount,commissionrate,commissionamount,sellernet,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (orderitemid) DO NOTHING RETURNING entryid`,
      [it.sellerid, it.orderid, it.orderitemid, it.productid, gross, rate, commission, gross - commission, rate === null ? 'unrated' : 'available']);
    if (r.length) { posted++; if (rate === null) unrated++; }
  }
  const reversed = await query(
    `UPDATE seller_ledger SET status='reversed' WHERE status IN ('available','unrated')
       AND (orderid IN (SELECT orderid FROM orders WHERE status IN ('returned','refunded','cancelled'))
            OR orderitemid IN (SELECT orderitemid FROM orderitems WHERE fulfillmentstatus IN ('returned','cancelled'))) RETURNING entryid`);
  const clawback = await query(
    `SELECT entryid, sellerid, orderid, sellernet FROM seller_ledger WHERE status='settled'
       AND (orderid IN (SELECT orderid FROM orders WHERE status IN ('returned','refunded','cancelled'))
            OR orderitemid IN (SELECT orderitemid FROM orderitems WHERE fulfillmentstatus IN ('returned','cancelled')))`);
  await audit.record(req, { action: 'ledger.accrued', entityType: 'seller_ledger', entityId: null, after: { posted, unrated, reversed: reversed.length, clawbackEntries: clawback.length } });
  ok(res, { posted, unrated, reversed: reversed.length, settledEntriesNeedingClawback: clawback,
            note: unrated ? 'Some entries are unrated: add a commission rule, then re-rate them manually.' : undefined });
}));

// ═══════════════ ADMIN: SETTLEMENTS ═══════════════

router.post('/admin/settlements', authenticate, financeAdmin,
  [body('sellerId').isInt(), body('periodStart').isISO8601(), body('periodEnd').isISO8601()], validate, wrap(async (req, res) => {
    const { sellerId, periodStart, periodEnd } = req.body;
    const pre = await one(
      `SELECT COUNT(*)::int AS n FROM seller_ledger WHERE sellerid=$1 AND status='available' AND createdat::date BETWEEN $2 AND $3`,
      [sellerId, periodStart, periodEnd]);
    if (!pre.n) return fail(res, 'No available ledger entries in that period', 409);
    const s = await one(
      `WITH s AS (
         INSERT INTO seller_settlements(sellerid,periodstart,periodend,grossamount,commissionamount,netamount,createdby)
         SELECT $1,$2,$3,COALESCE(SUM(grossamount),0),COALESCE(SUM(commissionamount),0),COALESCE(SUM(sellernet),0),$4
         FROM seller_ledger WHERE sellerid=$1 AND status='available' AND createdat::date BETWEEN $2 AND $3
         RETURNING *),
       u AS (
         UPDATE seller_ledger SET status='settled', settlementid=(SELECT settlementid FROM s)
         WHERE sellerid=$1 AND status='available' AND createdat::date BETWEEN $2 AND $3 RETURNING entryid)
       SELECT * FROM s`, [sellerId, periodStart, periodEnd, req.user.id]);
    await audit.record(req, { action: 'settlement.created', entityType: 'settlement', entityId: s.settlementid, amount: s.netamount,
      after: { sellerId, periodStart, periodEnd, gross: Number(s.grossamount), commission: Number(s.commissionamount), net: Number(s.netamount), entries: pre.n } });
    ok(res, s, 201);
  }));

router.get('/admin/settlements', authenticate, adminOnly, wrap(async (req, res) =>
  ok(res, await query(`SELECT st.*, s.businessname FROM seller_settlements st JOIN sellers s ON s.sellerid=st.sellerid ORDER BY st.createdat DESC LIMIT 100`))));

router.post('/admin/settlements/:id/approve', authenticate, financeAdmin, [param('id').isInt()], validate, wrap(async (req, res) => {
  const s = await one(`UPDATE seller_settlements SET status='approved' WHERE settlementid=$1 AND status='draft' RETURNING *`, [toInt(req.params.id)]);
  if (!s) return fail(res, 'Draft settlement not found', 404);
  await audit.record(req, { action: 'settlement.approved', entityType: 'settlement', entityId: s.settlementid, amount: s.netamount, before: { status: 'draft' }, after: { status: 'approved' } });
  ok(res, s);
}));

// Records that a payout happened OUTSIDE this system. Nothing here moves money.
router.post('/admin/settlements/:id/mark-paid', authenticate, financeAdmin,
  [param('id').isInt(), body('payoutReference').trim().notEmpty()], validate, wrap(async (req, res) => {
    const s = await one(`UPDATE seller_settlements SET status='paid',payoutreference=$1,paidat=NOW() WHERE settlementid=$2 AND status='approved' RETURNING *`,
      [req.body.payoutReference, toInt(req.params.id)]);
    if (!s) return fail(res, 'Approved settlement not found', 404);
    await audit.record(req, { action: 'settlement.paid', entityType: 'settlement', entityId: s.settlementid, amount: s.netamount,
      before: { status: 'approved' }, after: { status: 'paid', payoutReference: req.body.payoutReference, sellerId: s.sellerid } });
    ok(res, s);
  }));

router.post('/admin/settlements/:id/cancel', authenticate, financeAdmin, [param('id').isInt()], validate, wrap(async (req, res) => {
  const s = await one(`UPDATE seller_settlements SET status='cancelled' WHERE settlementid=$1 AND status IN ('draft','approved') RETURNING *`, [toInt(req.params.id)]);
  if (!s) return fail(res, 'Cancellable settlement not found', 404);
  await query(`UPDATE seller_ledger SET status='available', settlementid=NULL WHERE settlementid=$1`, [s.settlementid]);
  await audit.record(req, { action: 'settlement.cancelled', entityType: 'settlement', entityId: s.settlementid, amount: s.netamount, after: { status: 'cancelled', sellerId: s.sellerid } });
  ok(res, s);
}));

// ═══════════════ ADMIN: PERFORMANCE ═══════════════

router.get('/admin/sellers/:id/performance', authenticate, adminOnly, [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = toInt(req.params.id);
  const p = await one(
    `SELECT COUNT(*)::int AS itemssold,
            COUNT(*) FILTER (WHERE o.status='delivered')::int AS delivered,
            COUNT(*) FILTER (WHERE oi.fulfillmentstatus='cancelled' OR o.status='cancelled')::int AS cancelled,
            COUNT(*) FILTER (WHERE oi.fulfillmentstatus='returned' OR o.status IN ('returned','refunded'))::int AS returned
     FROM orderitems oi JOIN orders o ON o.orderid=oi.orderid JOIN products pr ON pr.productid=oi.productid WHERE pr.sellerid=$1`, [id]);
  const rating = await one('SELECT ROUND(AVG(averagerating) FILTER (WHERE reviewscount>0),2) AS avgrating FROM products WHERE sellerid=$1', [id]);
  const pct = n => (p.itemssold ? Math.round((n / p.itemssold) * 10000) / 100 : null);
  ok(res, { ...p, cancelRatePct: pct(p.cancelled), returnRatePct: pct(p.returned), avgProductRating: rating.avgrating });
}));

module.exports = router;
