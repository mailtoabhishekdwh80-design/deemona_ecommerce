// pages/Help.jsx — answers to the common questions, and how to reach us. Facts mirror the shop's real rules (services/storePolicy.js).
import React from 'react';
import { Link } from 'react-router-dom';

const SECTIONS = [
  ['Delivery', ['Standard delivery is free on orders of ₹499 or more and ₹49 below that.', 'Delivery takes about 3 days to major metros, 5 days elsewhere and up to 7 days to remote PIN codes. These dates are estimates.', 'Tracking appears on your order page once the order ships.']],
  ['Cancelling an order', ['You can cancel an order yourself while it is Pending or Confirmed, from Your Orders.', 'A paid online order cancelled before it ships is refunded automatically.', 'After delivery, use the return option instead.']],
  ['Returns and refunds', ['Request a return within 7 days of delivery from Returns & Orders.', 'Refunds go back to the original payment method within 5 to 7 business days once started.', 'Cash on Delivery refunds are arranged by our support team.']],
  ['Payments', ['We accept UPI, cards, net banking and Cash on Delivery. Online payments are processed securely by Razorpay; we never see your card number.', 'If money was deducted but your order shows unpaid, do not pay again. Tell Deemona AI or write to us and we will check it.']],
  ['Staying safe', ['Deemona will never ask for your password, OTP, card PIN or CVV by chat, call, email or SMS.', 'To report online financial fraud call 1930 or visit cybercrime.gov.in. For a medical or fire emergency call 112.']],
];

export default function Help() {
  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 20px', color: '#0F1111', lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Help</h1>
      <p style={{ color: '#565959', marginTop: 0 }}>Quick answers, and how to reach us.</p>

      <div style={{ background: '#fff8e6', border: '1px solid #f0d58a', borderRadius: 10, padding: '14px 16px', margin: '20px 0' }}>
        <strong>Fastest way to get help:</strong> tap <strong>Ask Deemona AI</strong> (bottom right of any page). It can check your order, answer questions about our policies,
        and record a complaint with a reference number so our team follows it up. Urgent reports (safety, fraud, a payment you did not make) are flagged to our team straight away.
      </div>

      {SECTIONS.map(([title, lines]) => (
        <section key={title} style={{ margin: '22px 0' }}>
          <h2 style={{ fontSize: 19, marginBottom: 6 }}>{title}</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>{lines.map(l => <li key={l}>{l}</li>)}</ul>
        </section>
      ))}

      <section style={{ margin: '26px 0' }}>
        <h2 style={{ fontSize: 19, marginBottom: 6 }}>Contact us</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>Support: <a href="mailto:support@deemona.com">support@deemona.com</a></li>
          <li>Complaints (Grievance Officer): <a href="mailto:grievance@deemona.com">grievance@deemona.com</a>. We acknowledge within 48 hours.</li>
          <li>Still not resolved? You can contact the National Consumer Helpline on 1800-11-4000.</li>
        </ul>
      </section>

      <p style={{ fontSize: 13, color: '#565959' }}>
        See also our <Link to="/legal/terms">Terms</Link> and <Link to="/legal/privacy">Privacy Notice</Link>.
      </p>
    </div>
  );
}
