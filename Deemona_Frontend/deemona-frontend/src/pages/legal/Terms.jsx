import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Terms() {
  const navigate = useNavigate();
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: '1px solid #ddd', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', marginBottom: 24, fontSize: 13 }}>← Back</button>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1B3A6B', marginBottom: 4 }}>Terms and Conditions</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 32 }}>Last Updated: April 18, 2026 | Deemona Commerce Private Limited</p>

      {[
        { title: '1. Acceptance of Terms', content: 'By creating an account, clicking "I Agree", accessing, browsing, or using the Platform in any manner, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions, our Privacy Policy, and Acceptable Use Policy. These Terms constitute a legally binding agreement between you and Deemona under the Indian Contract Act, 1872. You must be at least 18 years of age to use the Platform.' },
        { title: '2. Company Information', content: 'Deemona Commerce Private Limited, Registered Office: New Delhi, Delhi NCR — 110001, India. Email: legal@deemona.com | support@deemona.com. Grievance Officer designated under Rule 3(1)(c) of IT (Intermediary Guidelines) Rules, 2021.' },
        { title: '3. Account Registration and Security', content: 'You are solely responsible for maintaining the confidentiality of your login credentials and all activities that occur under your account. You must immediately notify Deemona at support@deemona.com of any unauthorised use. Deemona reserves the right to terminate, suspend, or restrict access to any account at its sole discretion.' },
        { title: '4. Products, Pricing and Availability', content: 'All products listed are subject to availability. Prices are in Indian Rupees (INR) and inclusive of applicable taxes unless stated otherwise. Deemona reserves the right to modify or discontinue any product or pricing without prior notice. In the event of a pricing error, Deemona reserves the right to cancel affected orders.' },
        { title: '5. Orders and Payments', content: 'An order is confirmed only upon receipt of a written Order Confirmation from Deemona via email. Deemona reserves the right to refuse or cancel any order at its sole discretion. All payments are processed by third-party payment gateways. Deemona is not liable for payment failures attributable to such processors.' },
        { title: '6. Shipping and Delivery', content: 'Estimated delivery timelines are indicative and not guaranteed. Risk of loss and title pass to the Buyer upon delivery. Deemona is not liable for delays caused by incorrect addresses provided by the Buyer.' },
        { title: '7. Returns, Refunds and Cancellations', content: 'Returns must be initiated within the return window specified on the product page. Products must be returned in original condition with all tags and packaging intact. Refunds will be processed within 5–7 business days. Certain categories including perishables, personalised items, and digital goods may not be eligible for returns.' },
        { title: '8. Intellectual Property', content: 'All content on the Platform is the exclusive property of Deemona or its licensors, protected under the Trade Marks Act, 1999, Copyright Act, 1957, and applicable Indian IP laws. You may not copy, reproduce, or distribute any content without prior written consent.' },
        { title: '9. Limitation of Liability', content: 'To the maximum extent permitted by law, Deemona shall not be liable for indirect, incidental, special, consequential, or punitive damages. Deemona\'s total cumulative liability shall not exceed the amount paid by you in the three months preceding the claim.' },
        { title: '10. Governing Law and Dispute Resolution', content: 'These Terms are governed by the laws of the Republic of India. Disputes shall be resolved through arbitration under the Arbitration and Conciliation Act, 1996, conducted in English in New Delhi. Subject to arbitration, the courts of New Delhi, Delhi NCR shall have exclusive jurisdiction.' },
        { title: '11. Grievance Redressal', content: 'Grievance Officer: grievance@deemona.com | New Delhi, Delhi NCR — 110001, India. Response Time: Within 48 hours. Unresolved complaints may be escalated to the National Consumer Helpline (1800-11-4000) or the Consumer Disputes Redressal Commission.' },
        { title: '12. Modifications to Terms', content: 'Deemona reserves the right to modify these Terms at any time. Updated Terms will be posted on the Platform with the revised date. Continued use of the Platform after changes constitutes acceptance of the revised Terms.' },
      ].map(section => (
        <div key={section.title} style={{ marginBottom: 28, paddingBottom: 28, borderBottom: '1px solid #eee' }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#1B3A6B', marginBottom: 10 }}>{section.title}</h2>
          <p style={{ fontSize: 14, color: '#444', lineHeight: 1.8 }}>{section.content}</p>
        </div>
      ))}

      <div style={{ background: '#f0f4ff', borderRadius: 8, padding: 20, marginTop: 16 }}>
        <p style={{ fontSize: 13, color: '#1B3A6B', fontWeight: 600, margin: 0 }}>© 2026 Deemona Commerce Private Limited. All Rights Reserved. | New Delhi, Delhi NCR, India</p>
      </div>
    </div>
  );
}
