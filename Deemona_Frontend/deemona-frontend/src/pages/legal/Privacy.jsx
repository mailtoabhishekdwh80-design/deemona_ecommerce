import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Privacy() {
  const navigate = useNavigate();
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: '1px solid #ddd', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', marginBottom: 24, fontSize: 13 }}>← Back</button>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1B3A6B', marginBottom: 4 }}>Privacy Policy</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 32 }}>Last Updated: April 18, 2026 | Deemona Commerce Private Limited</p>

      {[
        { title: '1. Introduction', content: 'Deemona Commerce Private Limited is committed to protecting your privacy in compliance with the Information Technology Act 2000, SPDI Rules 2011, Digital Personal Data Protection Act 2023, and Consumer Protection (E-Commerce) Rules 2020.' },
        { title: '2. Information We Collect', content: 'We collect: (a) Information you provide: name, email, phone, address, payment details, order history; (b) Automatic data: device info, usage data, location (approximate), cookies; (c) Third-party data: social login, payment processor confirmation, logistics updates.' },
        { title: '3. How We Use Your Information', content: 'We use your data for: processing and fulfilling orders; sending order confirmations and updates; customer support; fraud detection and prevention; personalising your experience; sending promotional communications (with consent); improving Platform performance; and legal compliance.' },
        { title: '4. Sharing of Your Information', content: 'We DO NOT sell your personal data. We share with: Sellers (for order fulfillment); logistics partners (delivery); payment processors (transaction processing); service providers (bound by confidentiality); legal authorities (when required by law); and successors in business transfers.' },
        { title: '5. Data Retention', content: 'Account information: duration of account + 5 years. Transaction records: 8 years (tax law). Communication records: 3 years. Payment records: as required by RBI. Log data: 1 year. Marketing preferences: until withdrawn.' },
        { title: '6. Your Rights', content: 'Under DPDPA 2023, you have the right to: access your data; correct inaccurate data; request erasure; withdraw consent; nominate a representative; and lodge grievances. Contact privacy@deemona.com to exercise your rights. We respond within 30 days.' },
        { title: '7. Security', content: 'We implement SSL/TLS encryption, AES-256 encryption at rest, multi-factor authentication, regular security audits, access controls, and secure data centres. In case of a breach affecting your rights, we will notify you and authorities as required by law.' },
        { title: '8. Cookies', content: 'We use essential cookies (necessary for functionality), analytics cookies (usage analysis), preference cookies (settings), and marketing cookies (relevant ads, require consent). Manage cookies through browser settings.' },
        { title: '9. Children\'s Privacy', content: 'The Platform is not intended for children under 18. We do not knowingly collect data from children. Contact privacy@deemona.com if you believe a child has provided us personal data.' },
        { title: '10. Grievance Officer', content: 'Grievance Officer / Data Protection Officer: grievance@deemona.com | dpo@deemona.com | New Delhi, Delhi NCR — 110001, India. Response Time: 48 hours. Unresolved grievances may be escalated to the Data Protection Board of India.' },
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
