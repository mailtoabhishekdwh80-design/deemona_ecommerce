with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace PAYMENT_METHODS with image-based ones
old = """const PAYMENT_METHODS = [
  { value: 'upi',         label: 'UPI',              icon: '[Phone]', desc: 'PhonePe, GPay, Paytm' },
  { value: 'credit_card', label: 'Credit Card',      icon: '[Card]', desc: 'Visa, Mastercard, Amex' },
  { value: 'debit_card',  label: 'Debit Card',       icon: '[Card]', desc: 'All bank debit cards' },
  { value: 'net_banking', label: 'Net Banking',       icon: '🏦', desc: 'All major banks' },
  { value: 'cod',         label: 'Cash on Delivery',  icon: '💵', desc: '+₹29 handling fee' },
];"""

new = """const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    logos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/PhonePe_Logo.png/200px-PhonePe_Logo.png', alt: 'PhonePe' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Google_Pay_Logo.svg/200px-Google_Pay_Logo.svg.png', alt: 'GPay' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Paytm_Logo_%28standalone%29.svg/200px-Paytm_Logo_%28standalone%29.svg.png', alt: 'Paytm' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/UPI-Logo-vector.svg/200px-UPI-Logo-vector.svg.png', alt: 'UPI' },
    ]},
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    logos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/200px-Visa_Inc._logo.svg.png', alt: 'Visa' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/200px-Mastercard-logo.svg.png', alt: 'Mastercard' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/American_Express_logo.svg/200px-American_Express_logo.svg.png', alt: 'Amex' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/RuPay.svg/200px-RuPay.svg.png', alt: 'RuPay' },
    ]},
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    logos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/200px-Visa_Inc._logo.svg.png', alt: 'Visa' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/200px-Mastercard-logo.svg.png', alt: 'Mastercard' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/RuPay.svg/200px-RuPay.svg.png', alt: 'RuPay' },
    ]},
  { value: 'net_banking', label: 'Net Banking', desc: 'All major banks supported',
    logos: [
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/SBI_Logo.svg/200px-SBI_Logo.svg.png', alt: 'SBI' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/HDFC_Bank_Logo.svg/200px-HDFC_Bank_Logo.svg.png', alt: 'HDFC' },
      { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/ICICI_Bank_Logo.svg/200px-ICICI_Bank_Logo.svg.png', alt: 'ICICI' },
    ]},
  { value: 'cod', label: 'Cash on Delivery', desc: '+₹29 handling fee applies',
    logos: [] },
];"""

code = code.replace(old, new)

# Fix the payment method rendering to show logos
old_render = """                    <span style={{ fontSize: 20 }}>{m.icon}</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{m.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{m.desc}</div>
                    </div>"""

new_render = """                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{m.label}</span>
                        {m.value === 'cod' && <span style={{ fontSize: 18 }}>💵</span>}
                        {m.value === 'net_banking' && <span style={{ fontSize: 18 }}>🏦</span>}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.desc}</div>
                      {m.logos && m.logos.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                          {m.logos.map(logo => (
                            <img key={logo.alt} src={logo.src} alt={logo.alt}
                              style={{ height: 22, maxWidth: 50, objectFit: 'contain', filter: 'grayscale(20%)' }}
                              onError={e => { e.target.style.display='none'; }}
                            />
                          ))}
                        </div>
                      )}
                    </div>"""

code = code.replace(old_render, new_render)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "logos" in code else "Pattern not found!")
