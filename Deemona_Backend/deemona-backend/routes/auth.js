// routes/auth.js  — Complete Authentication Routes (PostgreSQL Compatible)
'use strict';
const router    = require('express').Router();
const bcrypt    = require('bcryptjs');
const crypto    = require('crypto');
const speakeasy = require('speakeasy');
const qrcode    = require('qrcode');
const { body, param } = require('express-validator');
const pool      = require('../config/db');
const {
  signAccess, signRefresh, generateRefreshToken,
  saveRefreshToken, denylistToken, hashToken,
  authenticate, adminOnly, requireRole,
} = require('../middleware/auth');
const { ok, fail, wrap, validate } = require('../middleware/index');
const EmailService = require('../services/email');
const adminSecurity = require('../services/adminSecurity');
const { query } = require('../services/sql');

// Helper functions - use lowercase field names for PostgreSQL
// db shim's execute() returns [[rows],[fields]]; this returns the plain rows array either way
const rowsOf = (r) => { const a = r[0]; return Array.isArray(a[0]) ? a[0] : a; };

const userPayload = (c, role='customer') => ({ 
  id: c.customerid || c.CustomerID, 
  email: c.email || c.Email, 
  role, 
  jti: crypto.randomUUID() 
});

const adminPayload = (a) => ({ 
  id: a.adminid || a.AdminID, 
  email: a.email || a.Email, 
  role: a.role || a.Role, 
  jti: crypto.randomUUID() 
});

// POST /api/auth/register
router.post('/register',
  [body('firstName').notEmpty().trim(), body('lastName').notEmpty().trim(),
   body('email').isEmail().normalizeEmail(),
   body('password').isLength({min:8}).matches(/[A-Z]/).withMessage('Needs uppercase').matches(/[0-9]/).withMessage('Needs number'),
   body('phone').optional().isMobilePhone()], validate,
  wrap(async (req,res) => {
    const { firstName, lastName, email, phone, password } = req.body;
    const ex = rowsOf(await pool.execute('SELECT 1 FROM Customers WHERE Email=?', [email]));
    if (ex.length) return fail(res, 'Email already registered', 409);

    const hash = await bcrypt.hash(password, 12);
    const rows = rowsOf(await pool.execute(
      'INSERT INTO Customers(FirstName,LastName,Email,PhoneNumber,PasswordHash,LoyaltyPoints) VALUES(?,?,?,?,?,100) RETURNING CustomerID,FirstName,LastName,Email,LoyaltyPoints',
      [firstName, lastName, email, phone||null, hash]
    ));
    const customer = rows[0];
    const payload  = userPayload(customer);
    const access   = signAccess(payload);
    const refresh  = generateRefreshToken();
    await saveRefreshToken(customer.customerid || customer.CustomerID, 'customer', refresh, req);
    EmailService.sendWelcome({ ...customer, Email: customer.email || customer.Email, FirstName: customer.firstname || customer.FirstName }).catch(console.error);
    ok(res, { accessToken:access, refreshToken:refresh, expiresIn:900, customer }, 201);
  })
);

// POST /api/auth/login
router.post('/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()], validate,
  wrap(async (req,res) => {
    const { email, password, totpCode } = req.body;
    const rows = rowsOf(await pool.execute(
      'SELECT CustomerID,FirstName,LastName,Email,PasswordHash,accountstatus,FailedAttempts,LockedUntil,TwoFactorEnabled,LoyaltyPoints,LoyaltyTier FROM Customers WHERE Email=?',
      [email]
    ));
    if (!rows.length) return fail(res, 'Invalid credentials', 401);
    const c = rows[0];
    
    if (c.accountstatus !== 'active') {
      return fail(res, 'Account inactive', 403);
    }
    
    if (c.lockeduntil && new Date(c.lockeduntil) > new Date()) {
      return fail(res, `Account locked until ${new Date(c.lockeduntil).toISOString()}`, 429);
    }

    const valid = await bcrypt.compare(password, c.passwordhash);
    if (!valid) {
      const attempts = (c.failedattempts || 0) + 1;
      if (attempts >= 5) {
        const lockUntil = new Date(Date.now() + 30*60*1000);
        await pool.execute('UPDATE Customers SET FailedAttempts=?,LockedUntil=? WHERE CustomerID=?', [attempts, lockUntil, c.customerid]);
        return fail(res, 'Too many failed attempts. Account locked for 30 minutes.', 429);
      }
      await pool.execute('UPDATE Customers SET FailedAttempts=? WHERE CustomerID=?', [attempts, c.customerid]);
      return fail(res, 'Invalid credentials', 401);
    }

    if (c.twofactorenabled) {
      if (!totpCode) return ok(res, { requires2FA:true });
      const ok2fa = speakeasy.totp.verify({ secret:c.twofasecret, encoding:'base32', token:totpCode, window:1 });
      if (!ok2fa) return fail(res, 'Invalid 2FA code', 401);
    }

    await pool.execute('UPDATE Customers SET FailedAttempts=0,LockedUntil=NULL,LastLogin=NOW() WHERE CustomerID=?', [c.customerid]);
    const payload = userPayload(c);
    const access  = signAccess(payload);
    const refresh = generateRefreshToken();
    await saveRefreshToken(c.customerid, 'customer', refresh, req);
    ok(res, { 
      accessToken: access, 
      refreshToken: refresh, 
      expiresIn: 900, 
      customer: { 
        CustomerID: c.customerid, 
        FirstName: c.firstname, 
        LastName: c.lastname, 
        Email: c.email, 
        LoyaltyPoints: c.loyaltypoints, 
        LoyaltyTier: c.loyaltytier 
      } 
    });
  })
);

// POST /api/auth/token/refresh
router.post('/token/refresh', wrap(async (req,res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return fail(res, 'Refresh token required', 400);
  const rows = rowsOf(await pool.execute(
    `SELECT rt.*, c.CustomerID,c.Email,c.accountstatus,c.LoyaltyTier,c.LoyaltyPoints,
            a.AdminID,a.Email AS AdminEmail,a.Role
     FROM RefreshTokens rt
     LEFT JOIN Customers c ON rt.UserType='customer' AND c.CustomerID=rt.UserID
     LEFT JOIN AdminUsers a ON rt.UserType='admin'   AND a.AdminID=rt.UserID
     WHERE rt.TokenHash=? AND rt.IsRevoked=false AND rt.ExpiresAt > NOW()`,
    [hashToken(refreshToken)]
  ));
  if (!rows.length) return fail(res, 'Invalid or expired refresh token', 401);
  const row = rows[0];
  const utype = row.usertype || row.UserType;
  if (utype==='customer' && row.accountstatus!=='active')
    return fail(res, 'Account not active', 403);

  await pool.execute('UPDATE RefreshTokens SET IsRevoked=true,RevokedAt=NOW() WHERE TokenHash=?', [hashToken(refreshToken)]);

  let payload;
  if (utype==='customer') payload = { id:row.customerid || row.CustomerID, email:row.email || row.Email, role:'customer', jti:crypto.randomUUID() };
  else                           payload = { id:row.adminid || row.AdminID, email:row.adminemail || row.AdminEmail, role:row.role || row.Role, jti:crypto.randomUUID() };

  const newAccess  = signAccess(payload);
  const newRefresh = generateRefreshToken();
  await saveRefreshToken(row.userid || row.UserID, utype, newRefresh, req);
  ok(res, { accessToken:newAccess, refreshToken:newRefresh, expiresIn:900 });
}));

// POST /api/auth/logout
router.post('/logout', wrap(async (req,res) => {
  const { refreshToken } = req.body;
  const h = req.headers['authorization'];
  if (h?.startsWith('Bearer ')) {
    try {
      const p = require('jsonwebtoken').verify(h.slice(7), process.env.JWT_SECRET||'deemona-access-change-me');
      if (p.jti && p.exp) await denylistToken(p.jti, p.exp);
    } catch {}
  }
  if (refreshToken)
    await pool.execute('UPDATE RefreshTokens SET IsRevoked=true,RevokedAt=NOW() WHERE TokenHash=?', [hashToken(refreshToken)]);
  ok(res, { message:'Logged out successfully' });
}));

// POST /api/auth/logout/all
router.post('/logout/all', authenticate, wrap(async (req,res) => {
  await pool.execute('UPDATE RefreshTokens SET IsRevoked=true,RevokedAt=NOW() WHERE UserID=? AND UserType=? AND IsRevoked=false', [req.user.id, 'customer']);
  ok(res, { message:'All sessions terminated' });
}));

// GET /api/auth/me
router.get('/me', authenticate, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT CustomerID,FirstName,LastName,Email,PhoneNumber,Address,City,State,PostalCode,Country,
            LoyaltyPoints,LoyaltyTier,PreferredPaymentMethod,RegistrationDate,LastLogin,accountstatus,TwoFactorEnabled
     FROM Customers WHERE CustomerID=?`, [req.user.id]
  );
  if (!rows.length) return fail(res, 'User not found', 404);
  ok(res, rows[0]);
}));

// PUT /api/auth/change-password
router.put('/change-password', authenticate,
  [body('currentPassword').notEmpty(), body('newPassword').isLength({min:8})], validate,
  wrap(async (req,res) => {
    const { currentPassword, newPassword } = req.body;
    const [rows] = await pool.execute('SELECT PasswordHash FROM Customers WHERE CustomerID=?', [req.user.id]);
    if (!rows.length) return fail(res, 'User not found', 404);
    const pwdHash = rows[0].passwordhash || rows[0].PasswordHash;
    if (!await bcrypt.compare(currentPassword, pwdHash)) return fail(res, 'Current password incorrect', 401);
    const hash = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE Customers SET PasswordHash=? WHERE CustomerID=?', [hash, req.user.id]);
    ok(res, { message:'Password changed successfully' });
  })
);

// GET /api/auth/test-email - debug only
router.get('/test-email', wrap(async (req,res) => {
  console.log('[EMAIL TEST] SMTP_USER:', process.env.SMTP_USER);
  console.log('[EMAIL TEST] SMTP_HOST:', process.env.SMTP_HOST);
  console.log('[EMAIL TEST] NODE_ENV:', process.env.NODE_ENV);
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.SMTP_USER,
      subject: 'Deemona Test Email',
      text: 'This is a test email from Deemona!',
    });
    console.log('[EMAIL TEST] Sent successfully!');
    ok(res, { message: 'Test email sent!' });
  } catch(err) {
    console.error('[EMAIL TEST ERROR]', err.message);
    fail(res, err.message, 500);
  }
}));

// POST /api/auth/forgot-password
router.post('/forgot-password', [body('email').isEmail().normalizeEmail()], validate,
  wrap(async (req,res) => {
    const [rows] = await pool.execute('SELECT CustomerID,FirstName,Email FROM Customers WHERE Email=?', [req.body.email]);
    if (!rows.length) return ok(res, { message:'If that email exists, a reset link has been sent' });
    const token   = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60*60*1000);
    const custId = rows[0].customerid || rows[0].CustomerID;
    await pool.execute('UPDATE Customers SET PasswordResetToken=?,PasswordResetExpiry=? WHERE CustomerID=?', [token, expires, custId]);
    const resetLink = `${process.env.APP_URL || 'https://deemona-frontend-uee7.onrender.com'}/auth/reset-password/${token}`;
    EmailService.sendPasswordReset(rows[0], resetLink).catch(console.error);
    ok(res, { message:'If that email exists, a reset link has been sent' });
  })
);

// POST /api/auth/reset-password/:token
router.post('/reset-password/:token', [param('token').notEmpty(), body('password').isLength({min:8})], validate,
  wrap(async (req,res) => {
    const [rows] = await pool.execute(
      'SELECT CustomerID FROM Customers WHERE PasswordResetToken=? AND PasswordResetExpiry > NOW()',
      [req.params.token]
    );
    if (!rows.length) return fail(res, 'Reset token invalid or expired', 400);
    const hash = await bcrypt.hash(req.body.password, 12);
    const custId = rows[0].customerid || rows[0].CustomerID;
    await pool.execute('UPDATE Customers SET PasswordHash=?,PasswordResetToken=NULL,PasswordResetExpiry=NULL WHERE CustomerID=?', [hash, custId]);
    ok(res, { message:'Password reset successfully' });
  })
);

// POST /api/auth/2fa/setup
router.post('/2fa/setup', authenticate, wrap(async (req,res) => {
  const [rows] = await pool.execute('SELECT TwoFactorEnabled,Email FROM Customers WHERE CustomerID=?', [req.user.id]);
  const userEmail = rows[0].email || rows[0].Email;
  const twoFaEnabled = rows[0].twofactorenabled || rows[0].TwoFactorEnabled;
  if (twoFaEnabled) return fail(res, '2FA already enabled', 400);
  const secret = speakeasy.generateSecret({ length:20, name:`Deemona (${userEmail})` });
  await pool.execute('UPDATE Customers SET TwoFASecret=? WHERE CustomerID=?', [secret.base32, req.user.id]);
  const qr = await qrcode.toDataURL(secret.otpauth_url);
  ok(res, { secret:secret.base32, qrCode:qr });
}));

// POST /api/auth/2fa/verify
router.post('/2fa/verify', authenticate, [body('token').notEmpty()], validate,
  wrap(async (req,res) => {
    const [rows] = await pool.execute('SELECT TwoFASecret FROM Customers WHERE CustomerID=?', [req.user.id]);
    const secret = rows[0]?.twofasecret || rows[0]?.TwoFASecret;
    if (!secret) return fail(res, 'Setup 2FA first', 400);
    const verified = speakeasy.totp.verify({ secret, encoding:'base32', token:req.body.token, window:1 });
    if (!verified) return fail(res, 'Invalid 2FA token', 400);
    await pool.execute('UPDATE Customers SET TwoFactorEnabled=1 WHERE CustomerID=?', [req.user.id]);
    ok(res, { message:'2FA enabled successfully' });
  })
);

// DELETE /api/auth/2fa
router.delete('/2fa', authenticate, [body('password').notEmpty()], validate,
  wrap(async (req,res) => {
    const [rows] = await pool.execute('SELECT PasswordHash,TwoFASecret FROM Customers WHERE CustomerID=?', [req.user.id]);
    const pwdHash = rows[0].passwordhash || rows[0].PasswordHash;
    if (!await bcrypt.compare(req.body.password, pwdHash)) return fail(res, 'Invalid password', 401);
    await pool.execute('UPDATE Customers SET TwoFactorEnabled=false,TwoFASecret=NULL WHERE CustomerID=?', [req.user.id]);
    ok(res, { message:'2FA disabled' });
  })
);

// ── ADMIN AUTH ────────────────────────────────────────────

// POST /api/auth/admin/login
// Two-factor: an admin who has it enabled must also send `totpCode` (a 6-digit code or a one-time backup code).
// Roles that are required to use it (ADMIN_2FA_ROLES, default admin + super_admin) and have not set it up yet get a
// short-lived "setup only" token: it can reach the two-factor setup pages and nothing else (see authenticate()).
router.post('/admin/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()], validate,
  wrap(async (req,res) => {
    const { email, password, totpCode } = req.body;
    const [adminRows] = await pool.execute(
      'SELECT AdminID,FirstName,LastName,Email,PasswordHash,Role,IsActive,FailedAttempts,LockedUntil,TwoFactorEnabled,TwoFASecret,TwoFABackup,TwoFALastStep FROM AdminUsers WHERE Email=?',
      [email]
    );
    const rows = Array.isArray(adminRows[0]) ? adminRows[0] : adminRows;
    if (!rows.length) return fail(res, 'Invalid credentials', 401);
    const a = rows[0];
    const isActive = a.isactive !== undefined ? a.isactive : a.IsActive;
    if (!isActive) return fail(res, 'Account inactive', 403);

    const lockedUntil = a.lockeduntil || a.LockedUntil;
    if (lockedUntil && new Date(lockedUntil) > new Date())
      return fail(res, 'Account temporarily locked', 429);

    const adminId = a.adminid || a.AdminID;
    const adminEmail = a.email || a.Email;
    const role = a.role || a.Role;

    // A wrong password OR a wrong second-factor code counts as a failed attempt; the third locks the account for an hour.
    const failedAttempt = async (message) => {
      const attempts = (a.failedattempts || a.FailedAttempts || 0) + 1;
      if (attempts >= 3) {
        const lockUntil = new Date(Date.now()+60*60*1000);
        await pool.execute('UPDATE AdminUsers SET FailedAttempts=?,LockedUntil=? WHERE AdminID=?', [attempts, lockUntil, adminId]);
        adminSecurity.alerts.locked({ email: adminEmail }, req, lockUntil);
        return fail(res, 'Account locked for 1 hour', 429);
      }
      await pool.execute('UPDATE AdminUsers SET FailedAttempts=? WHERE AdminID=?', [attempts, adminId]);
      return fail(res, message, 401);
    };

    const pwdHash = a.passwordhash || a.PasswordHash;
    const valid = await bcrypt.compare(password, pwdHash);
    if (!valid) return failedAttempt('Invalid credentials');

    const twofaOn = a.twofactorenabled === true || a.twofactorenabled === 't' || a.twofactorenabled === 1;
    let method = 'password';
    if (twofaOn) {
      if (!totpCode) return ok(res, { requires2FA: true });
      const f = adminSecurity.checkSecondFactor(a, totpCode);
      if (!f.ok) return failedAttempt('Invalid 2FA code');
      method = f.method;
      if (f.method === 'totp') await pool.execute('UPDATE AdminUsers SET TwoFALastStep=? WHERE AdminID=?', [f.step, adminId]);
      else await pool.execute('UPDATE AdminUsers SET TwoFABackup=? WHERE AdminID=?', [JSON.stringify(f.remainingHashes), adminId]);
    }

    await pool.execute('UPDATE AdminUsers SET FailedAttempts=0,LockedUntil=NULL,LastLogin=NOW() WHERE AdminID=?', [adminId]);
    await pool.execute(
      'INSERT INTO AdminActivityLog(AdminID,Action,IPAddress,UserAgent) VALUES(?,?,?,?)',
      [adminId, method === 'backup' ? 'login_backup_code' : 'login', req.ip||null, req.headers['user-agent']?.slice(0,200)||null]
    );
    adminSecurity.alerts.login({ email: adminEmail }, req, method);

    const adminInfo = { AdminID: adminId, FirstName: a.firstname || a.FirstName, LastName: a.lastname || a.LastName, Email: adminEmail, Role: role };

    if (!twofaOn && adminSecurity.isEnforced(role)) {
      // Setup-only session: no refresh token, so it cannot be kept alive or used for anything else.
      const access = signAccess({ ...adminPayload(a), scope: '2fa_setup' });
      return ok(res, { twoFactorSetupRequired: true, accessToken: access, expiresIn: 900, admin: adminInfo });
    }

    const payload = adminPayload(a);
    const access  = signAccess(payload);
    const refresh = generateRefreshToken();
    await saveRefreshToken(adminId, 'admin', refresh, req);
    ok(res, { accessToken: access, refreshToken: refresh, expiresIn: 900, admin: adminInfo });
  })
);

// ── ADMIN TWO-FACTOR MANAGEMENT ──────────────────────────────
const anyAdmin = (req, res, next) =>
  adminSecurity.ADMIN_ROLES.includes(req.user?.role) ? next() : fail(res, 'Admin access required', 403);
const adminRow = async (id) => (await query('SELECT * FROM adminusers WHERE adminid=$1', [id]))[0];
const issueFullSession = async (a, req) => {
  const access = signAccess(adminPayload(a));
  const refresh = generateRefreshToken();
  await saveRefreshToken(a.adminid, 'admin', refresh, req);
  return { accessToken: access, refreshToken: refresh, expiresIn: 900 };
};

router.get('/admin/2fa/status', authenticate, anyAdmin, wrap(async (req, res) => {
  const a = await adminRow(req.user.id);
  if (!a) return fail(res, 'Admin not found', 404);
  let left = 0; try { left = JSON.parse(a.twofabackup || '[]').length; } catch { /* none */ }
  ok(res, { enabled: !!a.twofactorenabled, required: adminSecurity.isEnforced(a.role), backupCodesLeft: left, enabledAt: a.twofaenabledat || null });
}));

// Step 1: create a secret and show it (QR + text). It is not active until the first code is verified.
router.post('/admin/2fa/setup', authenticate, anyAdmin, wrap(async (req, res) => {
  const a = await adminRow(req.user.id);
  if (!a) return fail(res, 'Admin not found', 404);
  if (a.twofactorenabled) return fail(res, 'Two-factor is already on. Turn it off first if you need to set it up again.', 409);
  const secret = speakeasy.generateSecret({ length: 20, name: `Deemona Admin (${a.email})`, issuer: 'Deemona' });
  await query('UPDATE adminusers SET twofapending=$1 WHERE adminid=$2', [adminSecurity.sealSecret(secret.base32, a.adminid), a.adminid]);
  ok(res, { secret: secret.base32, qrCode: await qrcode.toDataURL(secret.otpauth_url) });
}));

// Step 2: prove the app works by entering the current code. Turns it on and returns the backup codes ONCE.
router.post('/admin/2fa/verify', authenticate, anyAdmin, [body('token').trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit code from your app')], validate,
  wrap(async (req, res) => {
    const a = await adminRow(req.user.id);
    if (!a) return fail(res, 'Admin not found', 404);
    if (a.twofactorenabled) return fail(res, 'Two-factor is already on', 409);
    const secret = adminSecurity.openSecret(a.twofapending, a.adminid);
    if (!secret) return fail(res, 'Start the setup first', 400);
    const step = adminSecurity.checkSecondFactor({ adminid: a.adminid, twofasecret: a.twofapending, twofalaststep: null }, req.body.token);
    if (!step.ok) return fail(res, 'That code is not right. Check the time on your phone and try the next code.', 400);
    const codes = adminSecurity.newBackupCodes();
    await query(`UPDATE adminusers SET twofactorenabled=true, twofasecret=$1, twofapending=NULL, twofabackup=$2, twofalaststep=$3, twofaenabledat=NOW() WHERE adminid=$4`,
      [a.twofapending, JSON.stringify(codes.hashes), step.step, a.adminid]);
    await query('INSERT INTO AdminActivityLog(AdminID,Action,IPAddress,UserAgent) VALUES($1,$2,$3,$4)', [a.adminid, '2fa_enabled', req.ip || null, req.headers['user-agent']?.slice(0, 200) || null]);
    adminSecurity.alerts.twofaChanged(a, req, 'turned on');
    const out = { message: 'Two-factor sign-in is on. Save your backup codes now: they are shown only once.', backupCodes: codes.plain };
    // The setup-only session is replaced by a normal one, so the admin can carry on without signing in again.
    if (req.user.scope === '2fa_setup') Object.assign(out, await issueFullSession(a, req));
    ok(res, out);
  }));

const needPasswordAndCode = [body('password').notEmpty(), body('token').trim().notEmpty().withMessage('Enter a code from your app or a backup code')];
async function reauth(req, res) {
  const a = await adminRow(req.user.id);
  if (!a) { fail(res, 'Admin not found', 404); return null; }
  if (!await bcrypt.compare(req.body.password, a.passwordhash)) { fail(res, 'Invalid password', 401); return null; }
  const f = adminSecurity.checkSecondFactor(a, req.body.token);
  if (!f.ok) { fail(res, 'Invalid 2FA code', 401); return null; }
  return { a, f };
}

router.post('/admin/2fa/backup-codes', authenticate, anyAdmin, needPasswordAndCode, validate, wrap(async (req, res) => {
  const r = await reauth(req, res); if (!r) return;
  const codes = adminSecurity.newBackupCodes();
  await query('UPDATE adminusers SET twofabackup=$1 WHERE adminid=$2', [JSON.stringify(codes.hashes), r.a.adminid]);
  adminSecurity.alerts.twofaChanged(r.a, req, 'given new backup codes (the old ones no longer work)');
  ok(res, { backupCodes: codes.plain, message: 'New backup codes created. The old ones no longer work.' });
}));

router.post('/admin/2fa/disable', authenticate, anyAdmin, needPasswordAndCode, validate, wrap(async (req, res) => {
  const a0 = await adminRow(req.user.id);
  if (a0 && adminSecurity.isEnforced(a0.role)) return fail(res, 'Two-factor is required for your role and cannot be turned off.', 403);
  const r = await reauth(req, res); if (!r) return;
  await query('UPDATE adminusers SET twofactorenabled=false, twofasecret=NULL, twofapending=NULL, twofabackup=NULL, twofalaststep=NULL WHERE adminid=$1', [r.a.adminid]);
  adminSecurity.alerts.twofaChanged(r.a, req, 'turned off');
  ok(res, { message: 'Two-factor sign-in is off.' });
}));

// A super admin can clear another admin's two-factor (lost phone AND lost backup codes). They must set it up again at next sign-in.
router.post('/admin/users/:id/2fa/reset', authenticate, requireRole('super_admin'), [param('id').isInt()], validate, wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (id === req.user.id) return fail(res, 'Use "turn off" or ask another super admin to reset your own', 400);
  const a = await adminRow(id);
  if (!a) return fail(res, 'Admin not found', 404);
  await query('UPDATE adminusers SET twofactorenabled=false, twofasecret=NULL, twofapending=NULL, twofabackup=NULL, twofalaststep=NULL WHERE adminid=$1', [id]);
  await query('UPDATE RefreshTokens SET IsRevoked=true, RevokedAt=NOW() WHERE UserID=$1 AND UserType=$2 AND IsRevoked=false', [id, 'admin']);
  await query('INSERT INTO AdminActivityLog(AdminID,Action,IPAddress,UserAgent) VALUES($1,$2,$3,$4)', [id, `2fa_reset_by_${req.user.id}`, req.ip || null, req.headers['user-agent']?.slice(0, 200) || null]);
  adminSecurity.alerts.twofaChanged(a, req, `reset by another administrator (${req.user.email})`);
  ok(res, { message: `Two-factor was reset for ${a.email}. They will be asked to set it up again at their next sign-in.` });
}));

// GET /api/auth/admin/me
router.get('/admin/me', authenticate, wrap(async (req,res) => {
  const [rows] = await pool.execute('SELECT AdminID,FirstName,LastName,Email,Role,IsActive,LastLogin FROM AdminUsers WHERE AdminID=?', [req.user.id]);
  if (!rows.length) return fail(res, 'Admin not found', 404);
  ok(res, rows[0]);
}));

// GET /api/auth/admin/users
router.get('/admin/users', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute('SELECT AdminID,FirstName,LastName,Email,Role,IsActive,LastLogin,CreatedAt FROM AdminUsers ORDER BY CreatedAt DESC');
  ok(res, rows);
}));

// POST /api/auth/admin/users
router.post('/admin/users', authenticate, adminOnly,
  [body('email').isEmail(), body('password').isLength({min:8}), body('role').isIn(['admin','manager','support'])], validate,
  wrap(async (req,res) => {
    const { firstName, lastName, email, password, role } = req.body;
    const [ex] = await pool.execute('SELECT 1 FROM AdminUsers WHERE Email=?', [email]);
    if (ex.length) return fail(res, 'Email already registered', 409);
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO AdminUsers(FirstName,LastName,Email,PasswordHash,Role) VALUES(?,?,?,?,?)',
      [firstName, lastName, email, hash, role]
    );
    ok(res, { adminID:result.insertId, message:'Admin user created' }, 201);
  })
);

// PATCH /api/auth/admin/users/:id/role
router.patch('/admin/users/:id/role', authenticate, adminOnly,
  [param('id').isInt(), body('role').isIn(['admin','manager','support'])], validate,
  wrap(async (req,res) => {
    await pool.execute('UPDATE AdminUsers SET Role=? WHERE AdminID=?', [req.body.role, parseInt(req.params.id)]);
    ok(res, { message:'Role updated' });
  })
);

// DELETE /api/auth/admin/users/:id
router.delete('/admin/users/:id', authenticate, adminOnly, [param('id').isInt()], validate,
  wrap(async (req,res) => {
    await pool.execute('UPDATE AdminUsers SET IsActive=false WHERE AdminID=?', [parseInt(req.params.id)]);
    ok(res, { message:'Admin user deactivated' });
  })
);

// GET /api/auth/admin/activity
router.get('/admin/activity', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(
    `SELECT al.*,CONCAT(a.FirstName,' ',a.LastName) AS AdminName
     FROM AdminActivityLog al LEFT JOIN AdminUsers a ON a.AdminID=al.AdminID
     ORDER BY al.CreatedAt DESC LIMIT 100`
  );
  ok(res, rows);
}));

module.exports = router;
