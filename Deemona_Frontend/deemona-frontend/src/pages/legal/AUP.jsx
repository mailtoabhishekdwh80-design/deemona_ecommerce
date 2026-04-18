import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function AUP() {
  const navigate = useNavigate();
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: '1px solid #ddd', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', marginBottom: 24, fontSize: 13 }}>← Back</button>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1B3A6B', marginBottom: 4 }}>Acceptable Use Policy</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 32 }}>Last Updated: April 18, 2026 | Deemona Commerce Private Limited</p>

      {[
        { title: '1. Fraudulent and Deceptive Conduct', content: 'Users must not submit false orders or reviews, engage in identity theft, manipulate prices, list counterfeit or stolen products, use stolen payment credentials, create multiple accounts to exploit promotions, or abuse refund mechanisms.' },
        { title: '2. Illegal Activities', content: 'Users must not use the Platform to sell illegal goods, engage in money laundering, violate FEMA 1999, breach PMLA 2002, violate the Indian Penal Code 1860, or conduct activities prohibited under the Consumer Protection Act 2019.' },
        { title: '3. Prohibited Products', content: 'Strictly prohibited: narcotics and controlled substances; weapons and explosives; human organs or trafficking items; CSAM; counterfeit currency; IP-infringing products; endangered species products; and items banned under Indian law.' },
        { title: '4. Harmful Technical Activities', content: 'Users must not introduce malware or viruses; conduct DDoS attacks or hacking; bypass security systems; use automated bots without permission; harvest other users\' data; conduct SQL injection or XSS attacks; or interfere with Platform functioning.' },
        { title: '5. Prohibited Content', content: 'Users must not upload content that is defamatory, obscene, or pornographic; promotes hate speech; incites violence or terrorism; infringes IP rights; constitutes spam or phishing; contains misinformation; or violates the IT Act 2000.' },
        { title: '6. Seller Prohibitions', content: 'Sellers must not list products without proper licences; misrepresent product quality or origin; engage in predatory pricing; divert buyers off-platform; discriminate against buyers; violate Legal Metrology Act 2009; or sell without valid GSTIN where required.' },
        { title: '7. Consequences of Violation', content: 'Violations may result in: immediate account suspension or termination; removal of listings or content; withholding of payments; civil legal action; reporting to Delhi Police Cyber Crime Cell; and permanent blacklisting from the Platform.' },
        { title: '8. Reporting Violations', content: 'Report violations to: abuse@deemona.com or grievance@deemona.com. Response Time: Within 24–48 hours. Deemona will investigate all reports promptly and take appropriate action.' },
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
