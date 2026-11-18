// routes/files.js — product image uploads and public image serving (mounted at /api/files)
//   GET  /api/files/:id             public; serves product images ONLY (a KYC document id answers 404, whatever its id)
//   POST /api/files/product-image   admin; multipart field "file" (JPEG / PNG / WebP, 1.5 MB max, checked by content)
// Seller product images and KYC documents live in routes/sellers.js and use the same services/fileStore.js.
'use strict';
const router = require('express').Router();
const { ok, fail, wrap, authenticate, adminOnly, limiters } = require('../middleware');
const files = require('../services/fileStore');
const { query } = require('../services/sql');

// Public address of this API (Render sits behind a proxy, so prefer the configured value).
const publicBase = req => (process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
const imageUrl = (req, fileid) => `${publicBase(req)}/api/files/${fileid}`;

router.get('/:id', wrap(async (req, res) => {
  const id = String(req.params.id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(res, 'Not found', 404);
  const meta = (await query("SELECT sha256 FROM stored_files WHERE fileid=$1 AND kind='product_image'", [id]))[0];
  if (!meta) return fail(res, 'Not found', 404);
  if (req.headers['if-none-match'] === `"${meta.sha256}"`) return res.status(304).end();
  const f = await files.load(id);
  files.sendFile(res, f, { publicCache: true });
}));

router.post('/product-image', limiters.write, authenticate, adminOnly, files.receiveSafe('product_image'), wrap(async (req, res) => {
  try {
    const saved = await files.save({ kind: 'product_image', ownertype: 'admin', ownerid: req.user.id, file: req.file });
    ok(res, { fileid: saved.fileid, url: imageUrl(req, saved.fileid), sizebytes: saved.sizebytes }, 201);
  } catch (e) { fail(res, e.message, e.status || 500); }
}));

router.imageUrl = imageUrl;
module.exports = router;
