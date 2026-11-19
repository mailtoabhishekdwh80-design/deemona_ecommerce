// services/support.js — support tickets, urgent alerts and customer notices.
//   createTicket()  records a complaint (from Deemona AI), emails an acknowledgement, and for urgent cases emails an alert.
//   Nothing here moves money or blocks accounts: it records and alerts, a person decides.
'use strict';
const { query } = require('./sql');

const CATEGORIES = ['order_issue', 'payment', 'refund', 'delivery', 'product_quality', 'return', 'account', 'safety', 'fraud', 'seller', 'other'];
const URGENT_REASONS = ['safety', 'fraud', 'unauthorized_payment', 'account_compromise', 'money_not_received', 'harassment', 'legal'];
const STATUSES = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];
const PRIORITIES = ['normal', 'high', 'urgent'];
const URGENT_LABEL = {
  safety: 'Safety risk (injury, fire, shock or similar)', fraud: 'Suspected fraud or scam', unauthorized_payment: 'Unauthorised payment or order',
  account_compromise: 'Account may be hacked', money_not_received: 'Money taken but no order or refund', harassment: 'Harassment or threats', legal: 'Legal or police mention',
};
const APP_URL = () => process.env.APP_URL || 'https://deemona-frontend-uee7.onrender.com';
const one = async (sql, p) => (await query(sql, p))[0];
const refOf = id => 'DT-' + String(id).padStart(6, '0');
const idOfRef = v => { const m = String(v || '').trim().match(/^(?:DT-?)?0*(\d{1,9})$/i); return m ? parseInt(m[1], 10) : null; };
const validEmail = e => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
const clip = (s, n) => String(s || '').replace(/\u0000/g, '').trim().slice(0, n);

// Urgent alert emails are capped so a flood of messages cannot flood the owner's inbox. Beyond the cap the ticket is
// still saved and still raises the critical alarm on the Monitor page.
const ALERT_CAP_PER_HOUR = () => Math.max(1, parseInt(process.env.SUPPORT_ALERT_CAP_PER_HOUR || '10', 10) || 10);

async function addMessage(ticketId, author, authorId, body, internal = false) {
  await query('INSERT INTO support_messages(ticketid, author, authorid, body, internal) VALUES($1,$2,$3,$4,$5)', [ticketId, author, authorId ?? null, clip(body, 4000), internal]);
}

async function alertUrgent(ticket, extra = {}) {
  const to = process.env.SECURITY_ALERT_EMAIL;
  if (!to) { console.warn('[SUPPORT] urgent ticket', refOf(ticket.ticketid), 'but SECURITY_ALERT_EMAIL is not set'); return { sent: false, reason: 'no_recipient' }; }
  const recent = await one("SELECT COUNT(*)::int AS n FROM support_tickets WHERE alertedat > NOW() - INTERVAL '1 hour'");
  if (recent.n >= ALERT_CAP_PER_HOUR()) return { sent: false, reason: 'rate_capped' };
  try {
    const who = ticket.customerid ? `Customer #${ticket.customerid}${extra.customerEmail ? ` (${extra.customerEmail})` : ''}` : `Guest ${ticket.contactemail || '(no email given)'} (not verified)`;
    await require('./email').sendSecurityAlert({
      to, subject: `[Deemona URGENT] ${refOf(ticket.ticketid)} ${URGENT_LABEL[ticket.urgentreason] || 'Urgent report'}`,
      heading: `Urgent customer report ${refOf(ticket.ticketid)}`,
      lines: [
        `Reason: ${URGENT_LABEL[ticket.urgentreason] || ticket.urgentreason || 'Urgent'}${ticket.source === 'ai_auto' ? ' (flagged automatically from the customer\'s message; please confirm)' : ''}`,
        `From: ${who}`, ticket.orderid ? `Order: #${ticket.orderid}` : 'Order: none given',
        `Subject: ${ticket.subject}`, `Summary: ${clip(ticket.summary, 600)}`,
        `Open it: ${APP_URL()}/admin/support`,
      ],
    });
    await query('UPDATE support_tickets SET alertedat=NOW() WHERE ticketid=$1', [ticket.ticketid]);
    await addMessage(ticket.ticketid, 'system', null, 'Urgent alert emailed to the owner.', true);
    return { sent: true };
  } catch (e) {
    console.error('[SUPPORT] urgent alert email failed:', e.message);
    await addMessage(ticket.ticketid, 'system', null, `Urgent alert email FAILED (${clip(e.message, 120)}). Check this ticket by hand.`, true).catch(() => {});
    return { sent: false, reason: 'send_failed' };
  }
}

/**
 * createTicket({ customerId, contactEmail, orderId, category, subject, summary, urgentReason, source })
 * returns { ok, ticketId, ref, priority, existing?, teamAlerted } or { ok:false, error }
 */
async function createTicket(a = {}) {
  const category = CATEGORIES.includes(a.category) ? a.category : null;
  if (!category) return { ok: false, error: `category must be one of: ${CATEGORIES.join(', ')}` };
  const subject = clip(a.subject, 200), summary = clip(a.summary, 4000);
  if (subject.length < 3 || summary.length < 10) return { ok: false, error: 'A short subject and a summary of what happened are needed.' };

  let customerId = Number.isInteger(+a.customerId) && +a.customerId > 0 ? +a.customerId : null;
  let contactEmail = null, customerEmail = null;
  if (customerId) {
    const c = await one('SELECT email FROM customers WHERE customerid=$1', [customerId]);
    if (!c) customerId = null; else customerEmail = c.email;
  }
  if (!customerId) {
    if (validEmail(a.contactEmail)) contactEmail = a.contactEmail.trim().toLowerCase();
    else if (!a.allowAnonymous) return { ok: false, error: 'The customer is not signed in. Ask for an email address we can reply to, or ask them to sign in.' };
  }

  let orderId = null;
  if (a.orderId != null && a.orderId !== '') {
    if (!customerId) return { ok: false, error: 'Order details can only be attached when the customer is signed in.' };
    const o = await one('SELECT orderid FROM orders WHERE orderid=$1 AND customerid=$2', [Number(a.orderId), customerId]);
    if (!o) return { ok: false, error: 'That order was not found on this customer\'s account.' };
    orderId = o.orderid;
  }

  const urgentReason = URGENT_REASONS.includes(a.urgentReason) ? a.urgentReason : (category === 'safety' ? 'safety' : category === 'fraud' ? 'fraud' : null);
  const priority = urgentReason ? 'urgent' : (['payment', 'refund'].includes(category) ? 'high' : 'normal');
  const source = a.source === 'ai_auto' ? 'ai_auto' : 'ai';

  // The same person describing the same problem twice in 15 minutes gets the existing ticket, not a second one.
  const dup = await one(`SELECT ticketid, priority FROM support_tickets WHERE status NOT IN ('resolved','closed') AND createdat > NOW() - INTERVAL '15 minutes'
      AND category=$1 AND urgentreason IS NOT DISTINCT FROM $3 AND ${customerId ? 'customerid=$2' : 'contactemail=$2'} ORDER BY ticketid DESC LIMIT 1`, [category, customerId || contactEmail, urgentReason]);   // a different emergency is never merged into an older ticket
  if (dup) return { ok: true, existing: true, ticketId: dup.ticketid, ref: refOf(dup.ticketid), priority: dup.priority, teamAlerted: false };

  const cap = await one(`SELECT COUNT(*)::int AS n FROM support_tickets WHERE createdat > NOW() - INTERVAL '1 day' AND ${customerId ? 'customerid=$1' : 'contactemail=$1'}`, [customerId || contactEmail]);
  if (cap.n >= (customerId ? 8 : 3)) return { ok: false, error: 'Several tickets were already raised today. Please add details to an existing ticket or wait for a reply.' };

  const t = await one(`INSERT INTO support_tickets(customerid, contactemail, verified, orderid, category, priority, urgentreason, subject, summary, source)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`, [customerId, contactEmail, Boolean(customerId), orderId, category, priority, urgentReason, subject, summary, source]);
  await addMessage(t.ticketid, 'ai', null, `Summary written by Deemona AI from the chat:\n${summary}`);

  let teamAlerted = false;
  if (priority === 'urgent') teamAlerted = (await alertUrgent(t, { customerEmail })).sent;
  const to = customerEmail || contactEmail;
  if (to) require('./email').sendTicketReceived({ to, ref: refOf(t.ticketid), subject, urgent: priority === 'urgent' }).catch(e => console.error('[SUPPORT] ack email failed:', e.message));
  return { ok: true, ticketId: t.ticketid, ref: refOf(t.ticketid), priority, teamAlerted };
}

module.exports = { createTicket, addMessage, alertUrgent, refOf, idOfRef, validEmail, clip, CATEGORIES, URGENT_REASONS, STATUSES, PRIORITIES, URGENT_LABEL };
