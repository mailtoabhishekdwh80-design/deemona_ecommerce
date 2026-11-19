// services/supportTools.js — the support side of Deemona AI: policy answers, complaints, urgent reports, ticket follow-up.
// Rules enforced here in code, not just in the prompt:
//   * a customer only ever sees their own tickets; internal admin notes are never returned
//   * a guest can raise a ticket only with a reply-to email, and gets no order data
//   * urgent reports email an alert; the assistant is told whether the alert really went out
//   * nothing here refunds, blocks or changes an order: it records and alerts, a person decides
'use strict';
const { query } = require('./sql');
const support = require('./support');
const { policyFor, POLICY_TOPICS } = require('./storePolicy');
const { refOf, idOfRef, clip } = support;
const one = async (sql, p) => (await query(sql, p))[0];

// ── Emergency signals in the customer's own words ─────────────────────────
// A safety net behind the model: phrases that almost always mean real trouble. A match never raises an alert on its
// own while the model handles the case; it (a) tells the model to treat the message as urgent and (b) if the model still
// files no ticket, a "high" ticket is saved automatically so a person sees it.
const SIGNALS = [
  ['safety', /\b(caught fire|on fire|burst into flames|exploded|explosion|blew up|electric(al)? shock|got shocked|shocked me|sparks? (came|flew)|burnt my|burned my|burn marks?|injur(ed|y)|hospital|allergic reaction|choking|poisoned|bleeding|overheated and)\b/i],
  ['unauthorized_payment', /\b(unauthori[sz]ed (transaction|payment|charge|order|purchase)|i (did not|didn'?t|never) (place|make|authori[sz]e|order)|not me who (ordered|paid)|someone (else )?(used|ordered|placed|paid)|charged twice|double charged|debited twice)\b/i],
  ['money_not_received', /\b((money|amount|payment) (got |was |has been |is )?(deducted|debited|cut)|paid but|charged but|deducted but)\b/i],
  ['account_compromise', /\b(account (was |got |has been |is )?(hacked|compromised|taken over)|(hacked|compromised) (my )?account|someone (else )?(logged|signed) (in|into)|unknown (login|device)|password (changed|reset) (by someone|without me))\b/i],
  ['fraud', /\b(fraud|scam|scammer|phishing|fake (website|seller|product|call|link)|asked (me )?for (my )?(otp|pin|cvv|password)|counterfeit)\b/i],
  ['harassment', /\b(harass(ed|ing|ment)|threaten(ed|ing)|abusive (call|message|delivery)|stalk(ed|ing))\b/i],
  ['legal', /\b(consumer (court|forum|commission)|legal notice|my lawyer|police complaint|file an? fir|cyber ?crime)\b/i],
];
function detectUrgent(text) {
  const t = String(text || '');
  for (const [reason, re] of SIGNALS) { const m = t.match(re); if (m) return { reason, matched: m[0] }; }
  return null;
}

const TOOLS = [
  {
    name: 'get_policy',
    description: `Look up the shop's real rules before answering a question about shipping, cancellation, returns, refunds, payments, cash on delivery, warranty, complaints/grievance contacts, privacy rights, or fraud and safety advice. Topics: ${POLICY_TOPICS.join(', ')}. Answer only from the facts returned.`,
    parameters: { type: 'object', properties: { topic: { type: 'string', enum: POLICY_TOPICS } }, required: ['topic'] },
  },
  {
    name: 'create_ticket',
    description: 'Record the customer\'s complaint, grievance or problem as a support ticket so a person follows it up. Use it when the customer reports something that went wrong (order, payment, refund, delivery, product, return, account, seller) and you cannot fully resolve it yourself, or when they ask to complain or escalate. Collect the order number (if there is one) and a clear description first; ask at most one short question. If the customer is not signed in you MUST pass contact_email (ask for it). Set urgent_reason for any emergency: safety (injury, fire, shock, medical), fraud (scam, phishing, fake seller), unauthorized_payment (a payment or order they did not make), account_compromise (account hacked), money_not_received (money taken but no order or refund), harassment, legal (court, police, lawyer). Never use it for a simple question you can answer.',
    parameters: {
      type: 'object',
      properties: {
        category:      { type: 'string', enum: support.CATEGORIES },
        subject:       { type: 'string', description: 'Short title, under 100 characters' },
        summary:       { type: 'string', description: 'What happened, in the customer\'s facts only: dates, amounts, order number, what they want. No guesses.' },
        order_id:      { type: 'integer', description: 'The customer\'s order number, if relevant (signed-in customers only)' },
        urgent_reason: { type: 'string', enum: support.URGENT_REASONS },
        contact_email: { type: 'string', description: 'Reply-to email, required only when the customer is not signed in' },
      },
      required: ['category', 'subject', 'summary'],
    },
  },
  {
    name: 'my_tickets',
    description: 'List the signed-in customer\'s support tickets (reference number, subject, status, whether we replied). Read-only.',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'ticket_status',
    description: 'Show one of the signed-in customer\'s tickets with the replies from our team. Accepts the number (e.g. 12) or the reference (e.g. DT-000012). Read-only.',
    parameters: { type: 'object', properties: { ticket: { type: 'string' } }, required: ['ticket'] },
  },
  {
    name: 'add_ticket_message',
    description: 'Add more information from the customer to one of their own open tickets (for example a photo description, a new date, or a reply to our team).',
    parameters: { type: 'object', properties: { ticket: { type: 'string' }, message: { type: 'string' } }, required: ['ticket', 'message'] },
  },
  {
    name: 'secure_account',
    description: 'Sign the customer out of ALL devices because they fear their account was hacked. Only when they clearly ask for it or agree to it. Also raise an account_compromise ticket. Tell them to change their password afterwards.',
    parameters: { type: 'object', properties: {} },
  },
];

const NEED_SIGNIN = JSON.stringify({ error: 'Customer is not signed in. Call show_signin so they can sign in.' });
const day = d => (d ? new Date(d).toISOString().slice(0, 10) : null);

async function ownTicket(userId, ref) {
  const id = idOfRef(ref);
  if (!id) return null;
  return one('SELECT * FROM support_tickets WHERE ticketid=$1 AND customerid=$2', [id, userId]);
}

async function run(name, input = {}, ctx = {}) {
  const { userId, state } = ctx;
  switch (name) {
    case 'get_policy':
      return JSON.stringify(policyFor(input.topic));

    case 'create_ticket': {
      const r = await support.createTicket({
        customerId: userId || null, contactEmail: input.contact_email, orderId: input.order_id,
        category: input.category, subject: input.subject, summary: input.summary, urgentReason: input.urgent_reason, source: 'ai',
      });
      if (!r.ok) return JSON.stringify({ ok: false, error: r.error });
      state.tickets.push({ ref: r.ref, priority: r.priority, existing: Boolean(r.existing) });
      return JSON.stringify({
        ok: true, reference: r.ref, priority: r.priority, alreadyOpen: Boolean(r.existing),
        teamAlerted: r.teamAlerted,
        acknowledgement: 'The team acknowledges within 48 hours.',
        note: r.priority === 'urgent'
          ? (r.teamAlerted ? 'The team has been alerted by email right now.' : 'It is marked urgent and will be reviewed first, but the alert email could not be confirmed: do NOT say someone has been alerted.')
          : 'Do not promise an outcome, refund or timeline beyond the acknowledgement above.',
      });
    }

    case 'my_tickets': {
      if (!userId) return NEED_SIGNIN;
      const rows = await query(`SELECT t.ticketid, t.subject, t.status, t.priority, t.category, t.createdat, t.updatedat,
          EXISTS(SELECT 1 FROM support_messages m WHERE m.ticketid=t.ticketid AND m.author='admin' AND NOT m.internal) AS replied
        FROM support_tickets t WHERE t.customerid=$1 ORDER BY t.ticketid DESC LIMIT 10`, [userId]);
      return JSON.stringify({ tickets: rows.map(t => ({ reference: refOf(t.ticketid), subject: t.subject, status: t.status, category: t.category, raised: day(t.createdat), lastUpdate: day(t.updatedat), teamHasReplied: t.replied })), ...(rows.length ? {} : { note: 'No tickets yet.' }) });
    }

    case 'ticket_status': {
      if (!userId) return NEED_SIGNIN;
      const t = await ownTicket(userId, input.ticket);
      if (!t) return JSON.stringify({ error: 'That ticket was not found on this customer\'s account.' });
      const msgs = await query(`SELECT author, body, createdat FROM support_messages WHERE ticketid=$1 AND NOT internal AND author IN ('admin','customer') ORDER BY messageid DESC LIMIT 5`, [t.ticketid]);
      return JSON.stringify({
        reference: refOf(t.ticketid), subject: t.subject, status: t.status, raised: day(t.createdat), lastUpdate: day(t.updatedat), order: t.orderid || null,
        resolvedOn: day(t.resolvedat),
        recent: msgs.reverse().map(m => ({ from: m.author === 'admin' ? 'Deemona team' : 'customer', on: day(m.createdat), text: clip(m.body, 500) })),
      });
    }

    case 'add_ticket_message': {
      if (!userId) return NEED_SIGNIN;
      const t = await ownTicket(userId, input.ticket);
      if (!t) return JSON.stringify({ error: 'That ticket was not found on this customer\'s account.' });
      if (t.status === 'closed') return JSON.stringify({ ok: false, error: 'That ticket is closed. Raise a new ticket instead.' });
      const text = clip(input.message, 2000);
      if (text.length < 3) return JSON.stringify({ ok: false, error: 'Message is empty.' });
      await support.addMessage(t.ticketid, 'customer', userId, text);
      await query(`UPDATE support_tickets SET updatedat=NOW(), status = CASE WHEN status IN ('resolved','waiting_customer') THEN 'open' ELSE status END, resolvedat = CASE WHEN status='resolved' THEN NULL ELSE resolvedat END WHERE ticketid=$1`, [t.ticketid]);
      return JSON.stringify({ ok: true, reference: refOf(t.ticketid), note: t.status === 'resolved' ? 'The ticket was reopened.' : 'Added to the ticket.' });
    }

    case 'secure_account':
      if (!userId) return JSON.stringify({ error: 'Customer is not signed in, so there is no session to end. Advise a password reset from the Sign in page.' });
      if (!state.actions.some(a => a.type === 'signout_all')) state.actions.push({ type: 'signout_all' });
      return JSON.stringify({ ok: true, note: 'All devices will be signed out as soon as you reply. Tell the customer to sign in again and change their password, and raise an account_compromise ticket if you have not.' });

    default:
      return undefined;          // not a support tool
  }
}

module.exports = { TOOLS, run, detectUrgent, SIGNALS };
