// services/storePolicy.js — the shop's rules in plain sentences, for Deemona AI to quote.
// Every line here mirrors what the code actually does or what the published Terms say. Nothing is invented:
// a topic with no rule in the system says so, and the assistant is told to point to the product page or support.
'use strict';

const returnDays = () => Math.max(0, parseInt(process.env.RETURN_WINDOW_DAYS || '7', 10) || 7);
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@deemona.com';
const GRIEVANCE_EMAIL = process.env.GRIEVANCE_EMAIL || 'grievance@deemona.com';

const TOPICS = {
  shipping: () => [
    'Standard delivery is free on orders of ₹499 or more and ₹49 below that.',
    'Estimated delivery is about 3 days to major metros (Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Kolkata, Pune), 5 days elsewhere and 7 days to remote PIN codes. These dates are estimates, not guarantees.',
    'Delivery timelines can slip if the address is wrong or incomplete.',
    'Tracking appears on the order page once the order ships.',
  ],
  cancellation: () => [
    'A customer can cancel an order themselves while it is Pending or Confirmed.',
    'Once an order is being packed (Processing), has shipped, or is under review, it cannot be cancelled from the app; support must be contacted.',
    'Cancelling a paid online order before it ships returns the stock and starts the refund automatically.',
    'After delivery, use the return option instead of cancelling.',
  ],
  returns: () => [
    `A return can be requested for delivered orders within ${returnDays()} days of delivery.`,
    'Reasons accepted: damaged, wrong item, not as described, not received, changed my mind, other. "Not received" can also be raised on a shipped order.',
    'A return covers whole order lines, and a line can have one live request at a time.',
    'Items must come back in original condition with tags and packaging. Some categories (perishables, personalised items, digital goods) may not be returnable.',
    'If a return is rejected, the customer can dispute the rejection from the Returns & Orders page.',
  ],
  refunds: () => [
    'Refunds go back to the original payment method and are expected within 5 to 7 business days once started.',
    'A prepaid order cancelled before shipping is refunded automatically.',
    'For returns, the refund amount is the item price plus its share of GST, minus its share of any discount.',
    'Cash on Delivery orders have no online payment to reverse, so any COD refund is arranged by the support team.',
    'How fast the money shows in the bank account depends on the bank or card network after we have sent it.',
  ],
  payments: () => [
    'Accepted at checkout: UPI, credit or debit card, net banking, and Cash on Delivery.',
    'Online payments are processed by Razorpay (cards, UPI, net banking). Deemona never sees or stores card numbers.',
    'If money was deducted but the order shows unpaid or pending, do not pay again; raise a complaint so the team can check it.',
    'GST is added at checkout (18% for most items, 5% on food and grocery, 0% on books).',
    'An order is confirmed once payment succeeds (or at once for Cash on Delivery) and the confirmation email is sent.',
  ],
  cod: () => [
    'Cash on Delivery is available at checkout: pay in cash or UPI when the parcel arrives.',
    'High-value or unusual COD orders may be held briefly for a safety review before shipping.',
  ],
  warranty: () => [
    'The shop has no warranty terms set up of its own. Warranty is usually provided by the brand; check the product page and the warranty card in the box, or raise a complaint if a product is faulty.',
  ],
  grievance: () => [
    `Complaints are recorded as a numbered ticket. The team acknowledges within 48 hours.`,
    `Grievance Officer: ${GRIEVANCE_EMAIL}. General support: ${SUPPORT_EMAIL}.`,
    'If a complaint is not resolved, the customer can approach the National Consumer Helpline at 1800-11-4000 or the Consumer Disputes Redressal Commission.',
  ],
  privacy: () => [
    'Under the Digital Personal Data Protection Act, 2023 a customer can ask to access, correct or erase their data, withdraw consent, and nominate a representative.',
    `Requests go to privacy@deemona.com or ${GRIEVANCE_EMAIL}; the policy promises a reply within 30 days.`,
  ],
  safety_and_fraud: () => [
    'Deemona will never ask for your password, OTP, card PIN or CVV on chat, phone, email or SMS. Never share them with anyone.',
    'For a medical or fire emergency call 112 first.',
    'To report online financial fraud in India call the cyber crime helpline 1930 or use cybercrime.gov.in. If a card or bank account was misused, call the bank or card issuer at once to block it.',
    'If an account looks hacked: sign out of all devices (the assistant can do this) and change the password.',
  ],
};

const NAMES = Object.keys(TOPICS);

function policyFor(topic) {
  const t = String(topic || '').toLowerCase().replace(/[^a-z_]/g, '');
  if (!TOPICS[t]) return { error: `No such topic. Available topics: ${NAMES.join(', ')}.` };
  return { topic: t, facts: TOPICS[t](), note: 'State only these facts. If the customer asks for something not listed here, say it is not in the shop rules and offer to raise a ticket.' };
}

module.exports = { policyFor, POLICY_TOPICS: NAMES };
