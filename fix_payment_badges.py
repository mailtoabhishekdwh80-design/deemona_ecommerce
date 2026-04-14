with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace entire PAYMENT_METHODS with styled badge approach
import re

# Remove old PAYMENT_METHODS
old = re.search(r"const PAYMENT_METHODS = \[.*?\];", code, re.DOTALL).group()

new = """const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    badges: [
      { text: 'PhonePe', color: '#5f259f', textColor: '#fff' },
      { text: 'GPay', color: '#1a73e8', textColor: '#fff' },
      { text: 'Paytm', color: '#002970', textColor: '#fff' },
      { text: 'UPI', color: '#ff6b00', textColor: '#fff' },
    ]},
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    badges: [
      { text: 'VISA', color: '#1a1f71', textColor: '#fff' },
      { text: 'MasterCard', color: '#eb001b', textColor: '#fff' },
      { text: 'Amex', color: '#007bc1', textColor: '#fff' },
      { text: 'RuPay', color: '#1a6634', textColor: '#fff' },
    ]},
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    badges: [
      { text: 'VISA', color: '#1a1f71', textColor: '#fff' },
      { text: 'MasterCard', color: '#eb001b', textColor: '#fff' },
      { text: 'RuPay', color: '#1a6634', textColor: '#fff' },
      { text: 'Maestro', color: '#007bc1', textColor: '#fff' },
    ]},
  { value: 'net_banking', label: 'Net Banking', desc: 'SBI, HDFC, ICICI & 50+ banks',
    badges: [
      { text: 'SBI', color: '#2d6a9f', textColor: '#fff' },
      { text: 'HDFC', color: '#004c8f', textColor: '#fff' },
      { text: 'ICICI', color: '#f37021', textColor: '#fff' },
      { text: '50+ Banks', color: '#555', textColor: '#fff' },
    ]},
  { value: 'cod', label: 'Cash on Delivery', desc: '+₹29 handling fee applies',
    badges: [
      { text: '💵 Cash', color: '#2e7d32', textColor: '#fff' },
      { text: 'On Delivery', color: '#555', textColor: '#fff' },
    ]},
];"""

code = code.replace(old, new)

# Fix the rendering - replace logos with badges
old_render = """                      {m.logos && m.logos.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                          {m.logos.map(logo => (
                            <div key={logo.alt} style={{ display:'flex', alignItems:'center', justifyContent:'center', background:'#f5f5f5', borderRadius:6, padding:'3px 8px', border:'1px solid #eee', minWidth:40, height:28 }}>
                              <img src={logo.src} alt={logo.alt}
                                style={{ height: 20, maxWidth: 48, objectFit: 'contain' }}
                                onError={e => { e.target.replaceWith(Object.assign(document.createElement('span'), {textContent: logo.emoji || logo.alt, style: 'font-size:12px;font-weight:600;color:#333'})); }}
                              />
                            </div>
                          ))}
                        </div>
                      )}"""

new_render = """                      {m.badges && m.badges.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                          {m.badges.map(badge => (
                            <span key={badge.text} style={{
                              background: badge.color,
                              color: badge.textColor,
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              letterSpacing: '0.5px',
                              display: 'inline-block',
                            }}>{badge.text}</span>
                          ))}
                        </div>
                      )}"""

code = code.replace(old_render, new_render)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
