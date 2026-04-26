with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace PAYMENT_METHODS with SVG logo versions
old = """// Payment methods with brand badges v2
const PAYMENT_METHODS = [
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

new = """// Payment methods with SVG logos
const PHONEPE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="36" height="20"><rect width="48" height="48" rx="8" fill="#5f259f"/><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">PhonePe</text></svg>`;
const GPAY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#1a73e8" font-size="11" font-family="Arial" font-weight="bold">GPay</text></svg>`;
const PAYTM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#002970"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="11" font-family="Arial" font-weight="bold">Paytm</text></svg>`;
const UPI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle" fill="#ff6b00" font-size="8" font-family="Arial" font-weight="bold">Powered by</text><text x="50%" y="72%" dominant-baseline="middle" text-anchor="middle" fill="#1a1f71" font-size="12" font-family="Arial" font-weight="bold">UPI</text></svg>`;
const VISA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#1a1f71"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="16" font-family="Arial" font-weight="bold" font-style="italic">VISA</text></svg>`;
const MC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 32" width="36" height="22"><rect width="50" height="32" rx="4" fill="white" stroke="#eee"/><circle cx="19" cy="16" r="11" fill="#EB001B"/><circle cx="31" cy="16" r="11" fill="#F79E1B"/><path d="M25 8.5a11 11 0 0 1 0 15 11 11 0 0 1 0-15z" fill="#FF5F00"/></svg>`;
const AMEX_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="#007bc1"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">AMEX</text></svg>`;
const RUPAY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 32" width="44" height="22"><rect width="80" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle" fill="#1a6634" font-size="12" font-family="Arial" font-weight="bold">RuPay</text><rect x="10" y="20" width="60" height="4" rx="2" fill="#f37021"/></svg>`;
const MAESTRO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 32" width="36" height="22"><rect width="50" height="32" rx="4" fill="white" stroke="#eee"/><circle cx="19" cy="16" r="11" fill="#003473"/><circle cx="31" cy="16" r="11" fill="#e2001a" opacity="0.85"/><text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="7" font-family="Arial" font-weight="bold">maestro</text></svg>`;
const SBI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#2d6a9f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="12" font-family="Arial" font-weight="bold">SBI</text></svg>`;
const HDFC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#004c8f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#e31837" font-size="10" font-family="Arial" font-weight="bold">HDFC</text></svg>`;
const ICICI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="white" stroke="#eee"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#f37021" font-size="10" font-family="Arial" font-weight="bold">ICICI</text></svg>`;
const AXIS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 32" width="40" height="22"><rect width="60" height="32" rx="4" fill="#800000"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="10" font-family="Arial" font-weight="bold">AXIS</text></svg>`;

const LogoBadge = ({ svg }) => (
  <span style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', background:'#f8f8f8', border:'1px solid #e0e0e0', borderRadius:5, padding:'2px 4px', margin:'0 2px' }}
    dangerouslySetInnerHTML={{ __html: svg }} />
);

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    logos: [PHONEPE_SVG, GPAY_SVG, PAYTM_SVG, UPI_SVG] },
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    logos: [VISA_SVG, MC_SVG, AMEX_SVG, RUPAY_SVG] },
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    logos: [VISA_SVG, MC_SVG, RUPAY_SVG, MAESTRO_SVG] },
  { value: 'net_banking', label: 'Net Banking', desc: 'SBI, HDFC, ICICI, Axis & 50+ banks',
    logos: [SBI_SVG, HDFC_SVG, ICICI_SVG, AXIS_SVG] },
  { value: 'cod', label: 'Cash on Delivery', desc: '+₹29 handling fee applies',
    logos: [] },
];"""

code = code.replace(old, new)

# Fix the badges render to use logos with LogoBadge
old_render = """                      {m.badges && m.badges.length > 0 && (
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

new_render = """                      {m.logos && m.logos.length > 0 && (
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                          {m.logos.map((svg, i) => <LogoBadge key={i} svg={svg} />)}
                        </div>
                      )}
                      {m.value === 'cod' && (
                        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 22 }}>💵</span>
                          <span style={{ fontSize: 12, color: '#007600', fontWeight: 600 }}>Pay on delivery</span>
                        </div>
                      )}"""

code = code.replace(old_render, new_render)

# Fix order summary badges too
old_summary = """{[
                {text:'UPI',color:'#ff6b00'},{text:'Visa',color:'#1a1f71'},
                {text:'Mastercard',color:'#eb001b'},{text:'RuPay',color:'#1a6634'}
              ].map(p => <span key={p.text} style={{ fontSize:10, padding:'3px 8px', background:p.color, borderRadius:4, color:'#fff', fontWeight:700, letterSpacing:'0.5px' }}>{p.text}</span>)}"""

new_summary = """{[UPI_SVG, VISA_SVG, MC_SVG, RUPAY_SVG].map((svg, i) => <LogoBadge key={i} svg={svg} />)}"""

code = code.replace(old_summary, new_summary)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "LogoBadge" in code else "Pattern issue!")
