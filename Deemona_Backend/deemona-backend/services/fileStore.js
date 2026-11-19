// services/fileStore.js — validated, optionally encrypted file storage in Postgres.
//
//  * The file TYPE is decided by looking at the bytes (magic numbers), never by the file name or the browser's claim.
//    A file whose bytes say "PNG" but whose declared type is "PDF" is rejected. SVG, HTML, scripts and executables
//    can never match, so they are rejected too.
//  * PDFs that contain active content (JavaScript, auto-launch actions, embedded files) are rejected.
//  * KYC documents are encrypted before they reach the database (AES-256-GCM, key in KYC_ENCRYPTION_KEY, bound to the
//    file id so a stolen row cannot be swapped into another record). Without the key, KYC uploads are refused rather than
//    stored in the clear.
//  * Product images are public by design and stored as they are.
'use strict';
const crypto = require('crypto');
const multer = require('multer');
const { query } = require('./sql');

const MB = 1024 * 1024;
const LIMITS = { kyc: 5 * MB, cod_evidence: 5 * MB, product_image: Math.round(1.5 * MB) };
const PRIVATE_KINDS = new Set(['kyc', 'cod_evidence']);      // encrypted at rest, never served publicly
const ALLOWED = {
  kyc: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  cod_evidence: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  product_image: ['image/jpeg', 'image/png', 'image/webp'],
};

// Look at the first bytes and say what the file really is.
function sniff(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (buf.slice(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  return null;
}

// Cheap screen for PDFs that can run code or open things on their own. (Not a virus scan; defence in depth, and the
// file is only ever served as a download with nosniff, never rendered inside our pages.)
function pdfHasActiveContent(buf) {
  const text = buf.toString('latin1');
  return /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA|RichMedia|XFA)\b/.test(text);
}

const cleanName = n => String(n || 'file').replace(/\\/g, '/').split('/').pop().replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';

// Returns { ok:true, mime } or { ok:false, error }.
function validate(kind, file) {
  if (!file || !file.buffer) return { ok: false, error: 'Please choose a file to upload' };
  if (!ALLOWED[kind]) return { ok: false, error: 'Unknown upload type' };
  if (file.size > LIMITS[kind]) return { ok: false, error: `File too large. The limit is ${(LIMITS[kind] / MB).toFixed(LIMITS[kind] % MB ? 1 : 0)} MB.` };
  const real = sniff(file.buffer);
  if (!real || !ALLOWED[kind].includes(real)) return { ok: false, error: `This file type is not accepted. Allowed: ${ALLOWED[kind].map(m => m.split('/')[1].toUpperCase()).join(', ')}.` };
  if (file.mimetype !== real) return { ok: false, error: 'The file content does not match its declared type' };
  if (real === 'application/pdf' && pdfHasActiveContent(file.buffer)) return { ok: false, error: 'This PDF contains active content (scripts or embedded files) and cannot be accepted. Please export a plain PDF or upload a photo.' };
  return { ok: true, mime: real };
}

// Multer that keeps the upload in memory (5 MB at most, one file) so nothing is ever written to disk.
const receive = kind => multer({ storage: multer.memoryStorage(), limits: { fileSize: LIMITS[kind], files: 1, fields: 10 } }).single('file');
// Wrap multer so its errors become tidy JSON instead of a stack trace.
const receiveSafe = kind => (req, res, next) => receive(kind)(req, res, err => {
  if (!err) return next();
  const msg = err.code === 'LIMIT_FILE_SIZE' ? `File too large. The limit is ${(LIMITS[kind] / MB).toFixed(LIMITS[kind] % MB ? 1 : 0)} MB.` : 'The upload could not be read';
  res.status(400).json({ success: false, error: msg });
});

// ── encryption ──
function keyOrNull() {
  const k = process.env.KYC_ENCRYPTION_KEY || '';
  return /^[0-9a-fA-F]{64}$/.test(k) ? Buffer.from(k, 'hex') : null;
}
const encryptionReady = () => !!keyOrNull();

function encrypt(buf, fileid) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', keyOrNull(), iv);
  c.setAAD(Buffer.from(fileid));
  const data = Buffer.concat([c.update(buf), c.final()]);
  return { data, iv, tag: c.getAuthTag() };
}
function decrypt(row) {
  const d = crypto.createDecipheriv('aes-256-gcm', keyOrNull(), row.iv);
  d.setAAD(Buffer.from(row.fileid));
  d.setAuthTag(row.authtag);
  return Buffer.concat([d.update(row.data), d.final()]);
}

// Validate and store. Returns { fileid, mimetype, sizebytes } or throws { status, message }.
async function save({ kind, ownertype, ownerid, file }) {
  const v = validate(kind, file);
  if (!v.ok) throw Object.assign(new Error(v.error), { status: 400 });
  const fileid = crypto.randomUUID();
  const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
  let data = file.buffer, iv = null, tag = null, encrypted = false;
  if (PRIVATE_KINDS.has(kind)) {
    if (!encryptionReady()) throw Object.assign(new Error('Secure document storage is not configured yet. Please contact support.'), { status: 503 });
    const e = encrypt(file.buffer, fileid);
    data = e.data; iv = e.iv; tag = e.tag; encrypted = true;
  }
  await query(
    `INSERT INTO stored_files(fileid, kind, ownertype, ownerid, filename, mimetype, sizebytes, sha256, encrypted, iv, authtag, data)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [fileid, kind, ownertype, ownerid, cleanName(file.originalname), v.mime, file.size, sha256, encrypted, iv, tag, data]);
  return { fileid, mimetype: v.mime, sizebytes: file.size, sha256 };
}

// Load a file's bytes (decrypting if needed). Returns null if there is no such file.
async function load(fileid) {
  if (!/^[0-9a-f-]{36}$/i.test(String(fileid))) return null;
  const row = (await query('SELECT * FROM stored_files WHERE fileid=$1', [fileid]))[0];
  if (!row) return null;
  const buffer = row.encrypted ? decrypt(row) : row.data;
  return { meta: row, buffer };
}

// Headers for serving a stored file safely.
function sendFile(res, { meta, buffer }, { download = false, publicCache = false } = {}) {
  res.set({
    'Content-Type': meta.mimetype,
    'Content-Length': buffer.length,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${cleanName(meta.filename).replace(/"/g, '')}"`,
    'Cross-Origin-Resource-Policy': publicCache ? 'cross-origin' : 'same-site',
    'Cache-Control': publicCache ? 'public, max-age=31536000, immutable' : 'private, no-store',
    ...(publicCache ? { ETag: `"${meta.sha256}"` } : {}),
  });
  res.status(200).end(buffer);
}

const logAccess = (fileid, actortype, actorid, ip, action = 'view') =>
  query('INSERT INTO file_access_log(fileid,actortype,actorid,action,ip) VALUES($1,$2,$3,$4,$5)', [fileid, actortype, actorid ?? null, action, ip || null]).catch(e => console.error('[files] access log failed:', e.message));

module.exports = { sniff, validate, receiveSafe, save, load, sendFile, logAccess, encryptionReady, LIMITS, ALLOWED, cleanName };
