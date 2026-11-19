// services/email.js - Email service.
// Sends through SMTP when SMTP_HOST, SMTP_USER and SMTP_PASS are all set (sender = SMTP_FROM, or the SMTP user);
// otherwise, or if SMTP fails and a Resend key exists, through Resend.
'use strict';
const { Resend } = require('resend');

let _resend;
const getResend = () => (_resend ||= new Resend(process.env.RESEND_API_KEY));   // created on first use, so SMTP-only setups need no Resend key
// Resend sender. Must be an address on a domain verified in the Resend account that owns RESEND_API_KEY,
// e.g. "Deemona <orders@mail.deemona.com>". Falls back to Resend's test sender, which only delivers to the account owner.
const FROM = process.env.RESEND_FROM || 'Deemona <onboarding@resend.dev>';

const smtpOn = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
const resendOn = () => !!process.env.RESEND_API_KEY;
let _tx;
const transport = () => {
  if (_tx) return _tx;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  _tx = require('nodemailer').createTransport({
    host: process.env.SMTP_HOST, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 15000,
  });
  return _tx;
};
// If SMTP fails (for example the host blocks the port) and Resend is available, skip SMTP for a few minutes
// so every email does not wait for the SMTP timeout first.
let smtpDownUntil = 0;
const SMTP_RETRY_AFTER_MS = 5 * 60 * 1000;
const SMTP_HARD_CAP_MS = 10000;
const smtpUsable = () => smtpOn() && !(resendOn() && Date.now() < smtpDownUntil);
const smtpFrom = () => process.env.SMTP_FROM || `Deemona <${process.env.SMTP_USER}>`;
const APP_URL = process.env.APP_URL || 'https://deemona-frontend-uee7.onrender.com';

const base = (title, bodyHTML) => `
<!DOCTYPE html><html><head>
<meta charset="UTF-8"/>
<title>${title}</title>
<style>
  body{margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f5f5f5}
  .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .header{background:#0f172a;padding:28px 32px;text-align:center}
  .header h1{color:#f59e0b;margin:0;font-size:22px}
  .header p{color:rgba(255,255,255,.5);margin:4px 0 0;font-size:13px}
  .body{padding:32px}
  .body h2{color:#111827;margin:0 0 8px;font-size:18px}
  .body p{color:#374151;font-size:14px;line-height:1.65;margin:0 0 16px}
  .btn{display:inline-block;background:#f59e0b;color:#0f172a!important;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;margin:8px 0}
  .divider{border:none;border-top:1px solid #e5e7eb;margin:24px 0}
  .footer{background:#f9fafb;padding:20px 32px;text-align:center;font-size:12px;color:#9ca3af}
</style>
</head>
<body><div class="wrap">
<div class="header"><h1>Deemona</h1><p>Discover · Dream · Deliver</p></div>
<div class="body">${bodyHTML}</div>
<hr class="divider"/>
<div class="footer"><p>© ${new Date().getFullYear()} Deemona Commerce Pvt. Ltd.</p></div>
</div></body></html>`;

const sendViaResend = async ({ to, subject, html }) => {
  const { data, error } = await getResend().emails.send({ from: FROM, to: [to], subject, html });
  if (error) { console.error('[EMAIL ERROR] Resend error:', JSON.stringify(error)); throw new Error(error.message || 'Resend failed'); }
  console.log('[EMAIL] Sent via Resend. ID:', data?.id);
  return data;
};

const send = async ({ to, subject, html }) => {
  console.log('[EMAIL] Sending to:', to, 'Subject:', subject);
  let smtpError;
  if (smtpUsable()) {
    try {
      const info = await Promise.race([
        transport().sendMail({ from: smtpFrom(), to, subject, html }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('SMTP did not answer in time')), SMTP_HARD_CAP_MS)),
      ]);
      console.log('[EMAIL] Sent via SMTP. ID:', info?.messageId);
      smtpDownUntil = 0;
      return { id: info?.messageId };
    } catch (err) {
      smtpError = err; smtpDownUntil = Date.now() + SMTP_RETRY_AFTER_MS;
      console.error('[EMAIL ERROR] SMTP failed:', err.message);
      if (!resendOn()) throw err;
      console.error('[EMAIL] Falling back to Resend');
    }
  }
  try { return await sendViaResend({ to, subject, html }); }
  catch (err) {
    console.error('[EMAIL ERROR]', err.message);
    throw smtpError ? new Error(`SMTP failed (${smtpError.message}) and Resend failed (${err.message})`) : err;
  }
};

const EmailService = {
  // Plain security notice for an admin account (sign-in, lock-out, two-factor changes).
  // Also goes to SECURITY_ALERT_EMAIL when that is set, so an owner can be told on a second mailbox.
  async sendSecurityAlert({ to, subject, heading, lines = [] }) {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const html = base(subject, `<h2>${esc(heading)}</h2>${lines.map(l => `<p>${esc(l)}</p>`).join('')}`);
    const extra = process.env.SECURITY_ALERT_EMAIL && process.env.SECURITY_ALERT_EMAIL.toLowerCase() !== String(to).toLowerCase() ? process.env.SECURITY_ALERT_EMAIL : null;
    await send({ to, subject, html });
    if (extra) await send({ to: extra, subject, html }).catch(() => {});
  },

  // Written acknowledgement of a complaint (the published policy promises a first response within 48 hours).
  async sendTicketReceived({ to, ref, subject, urgent }) {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    await send({ to, subject: `We received your complaint ${ref}`, html: base('Complaint received', `
      <h2>We have received your complaint</h2>
      <p>Your reference number is <strong>${esc(ref)}</strong>.</p>
      <p>Subject: ${esc(subject)}</p>
      <p>${urgent ? 'You told us this is urgent, so our team has been alerted. ' : ''}Our team will reply within 48 hours. You can ask Deemona AI for the status of ${esc(ref)} at any time.</p>
      <p>Never share your password, OTP or card details with anyone, including us.</p>`) });
  },

  // A reply from the support team on a complaint.
  async sendSupportReply({ to, ref, subject, message }) {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    await send({ to, subject: `Update on your complaint ${ref}`, html: base('Complaint update', `
      <h2>Update on ${esc(ref)}</h2>
      <p>Subject: ${esc(subject)}</p>
      <div style="background:#f6f6f6;border-radius:6px;padding:12px;white-space:pre-wrap">${esc(message)}</div>
      <p>To reply, open Deemona AI in the shop and ask about ${esc(ref)}.</p>`) });
  },

  async sendWelcome(customer) {
    await send({
      to: customer.Email,
      subject: 'Welcome to Deemona!',
      html: base('Welcome', `
        <h2>Welcome, ${customer.FirstName}!</h2>
        <p>Your account is ready. We have added <strong>100 loyalty points</strong> as a welcome gift.</p>
        <a href="${APP_URL}/shop" class="btn">Start Shopping</a>
      `),
    });
  },

  async sendPasswordReset(customer, resetLink) {
    await send({
      to: customer.Email,
      subject: 'Reset Your Deemona Password',
      html: base('Password Reset', `
        <h2>Reset your password</h2>
        <p>Hi ${customer.FirstName}, we received a request to reset your password.</p>
        <p>This link expires in <strong>1 hour</strong>. If you did not request this, ignore this email.</p>
        <a href="${resetLink}" class="btn">Reset Password</a>
        <hr class="divider"/>
        <p style="font-size:12px;color:#9ca3af">If the button does not work, copy this link:<br/>
        <a href="${resetLink}" style="color:#6b7280;word-break:break-all">${resetLink}</a></p>
      `),
    });
  },

  async sendOrderConfirmation(order, customer, items) {
    const rows = items.map(i => `<tr><td>${i.ProductName}</td><td>${i.Quantity}</td><td>Rs.${i.UnitPrice}</td></tr>`).join('');
    await send({
      to: customer.Email,
      subject: `Order Confirmed - #${order.OrderID}`,
      html: base('Order Confirmed', `
        <h2>Your order is confirmed!</h2>
        <p>Hi ${customer.FirstName}, order <strong>#${order.OrderID}</strong> is being processed.</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr><th>Product</th><th>Qty</th><th>Price</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p><strong>Total: Rs.${order.TotalAmount}</strong></p>
        <a href="${APP_URL}/orders/${order.OrderID}" class="btn">Track Order</a>
      `),
    });
  },

  async sendOrderCancelled(order, customer) {
    await send({
      to: customer.Email,
      subject: `Order #${order.OrderID} Cancelled`,
      html: base('Order Cancelled', `
        <h2>Order cancelled</h2>
        <p>Hi ${customer.FirstName}, your order <strong>#${order.OrderID}</strong> has been cancelled.</p>
        <a href="${APP_URL}/shop" class="btn">Continue Shopping</a>
      `),
    });
  },

  async sendShipmentDispatched(order, customer, shipping) {
    await send({
      to: customer.Email,
      subject: `Order #${order.OrderID} Shipped!`,
      html: base('Order Shipped', `
        <h2>Your order is on its way!</h2>
        <p>Hi ${customer.FirstName}, your order has been dispatched.</p>
        <p><strong>Tracking:</strong> ${shipping.TrackingNumber}</p>
      `),
    });
  },

  async sendLowStockAlert(adminEmail, alerts) {
    await send({
      to: adminEmail,
      subject: `${alerts.length} Low Stock Alerts`,
      html: base('Stock Alert', `
        <h2>Low Stock Alert</h2>
        <p>${alerts.length} products need reordering.</p>
      `),
    });
  },

  async sendAbandonedCart(customer, cartValue) {
    await send({
      to: customer.Email,
      subject: 'You left something in your cart!',
      html: base('Complete Your Order', `
        <h2>Your cart is waiting, ${customer.FirstName}!</h2>
        <p>You have Rs.${cartValue} worth of items waiting.</p>
        <a href="${APP_URL}/cart" class="btn">Complete Purchase</a>
      `),
    });
  },

  async sendDeliveryConfirmation(order, customer) {
    await send({
      to: customer.Email,
      subject: `Order #${order.OrderID} Delivered!`,
      html: base('Order Delivered', `
        <h2>Your order has been delivered!</h2>
        <p>Hi ${customer.FirstName}, we hope you love your purchase.</p>
        <a href="${APP_URL}/orders/${order.OrderID}" class="btn">Leave a Review</a>
      `),
    });
  },

  async sendTierUpgrade(customer, oldTier, newTier) {
    await send({
      to: customer.Email,
      subject: `You have been upgraded to ${newTier} tier!`,
      html: base('Tier Upgrade', `
        <h2>Congratulations! You have reached ${newTier} tier!</h2>
        <p>Hi ${customer.FirstName}, you have been upgraded from ${oldTier} to ${newTier}!</p>
        <a href="${APP_URL}/account" class="btn">View Benefits</a>
      `),
    });
  },

  async sendPriceDrop(customer, product, oldPrice, newPrice) {
    await send({
      to: customer.Email,
      subject: `Price drop on ${product.Name}!`,
      html: base('Price Drop', `
        <h2>Price drop on your wishlist item!</h2>
        <p><strong>${product.Name}</strong> dropped from Rs.${oldPrice} to Rs.${newPrice}!</p>
        <a href="${APP_URL}/product/${product.ProductID}" class="btn">Buy Now</a>
      `),
    });
  },
};

EmailService.verifySmtp = () => transport().verify();   // used by the Monitor page's live check
EmailService.smtpOn = smtpOn;
EmailService._resetSmtpBreaker = () => { smtpDownUntil = 0; };   // tests only
EmailService.resendOn = resendOn;
module.exports = EmailService;
