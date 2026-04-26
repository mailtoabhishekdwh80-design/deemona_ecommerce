import re

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Find the LogoBadge component and replace it with PaymentBadge
logobadge_pattern = r"const LogoBadge = \{[^}]+\}[^;]+;"
paymentbadge_component = """const PaymentBadge = ({ name, color, bgColor }) => (
  <div style={{
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 10px',
    backgroundColor: bgColor || '#f5f5f5',
    border: '1px solid #ddd',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 'bold',
    color: color || '#333',
    margin: '0 4px',
    minWidth: 50,
    justifyContent: 'center'
  }}>
    {name}
  </div>
);"""

content = re.sub(logobadge_pattern, paymentbadge_component, content, flags=re.DOTALL)

# Replace PAYMENT_METHODS array with badges version
payment_methods_new = """const PAYMENT_METHODS = [
  { 
    value: 'upi', 
    label: 'UPI', 
    desc: 'PhonePe, GPay, Paytm & more',
    badges: [
      { name: 'PhonePe', color: '#fff', bgColor: '#5f259f' },
      { name: 'GPay', color: '#1a73e8', bgColor: '#fff' },
      { name: 'Paytm', color: '#fff', bgColor: '#00b9f5' },
      { name: 'UPI', color: '#ff6600', bgColor: '#fff' }
    ]
  },
  { 
    value: 'credit_card', 
    label: 'Credit Card', 
    desc: 'Visa, Mastercard, Amex, RuPay',
    badges: [
      { name: 'VISA', color: '#fff', bgColor: '#1a1f71' },
      { name: 'Mastercard', color: '#fff', bgColor: '#eb001b' },
      { name: 'AMEX', color: '#fff', bgColor: '#006fcf' },
      { name: 'RuPay', color: '#fff', bgColor: '#097939' }
    ]
  },
  { 
    value: 'debit_card', 
    label: 'Debit Card', 
    desc: 'All bank debit cards accepted',
    badges: [
      { name: 'VISA', color: '#fff', bgColor: '#1a1f71' },
      { name: 'Mastercard', color: '#fff', bgColor: '#eb001b' },
      { name: 'RuPay', color: '#fff', bgColor: '#097939' }
    ]
  },
  { 
    value: 'netbanking', 
    label: 'Net Banking', 
    desc: 'All Indian banks',
    badges: []
  },
  { 
    value: 'cod', 
    label: 'Cash on Delivery', 
    desc: 'Pay when you receive',
    badges: []
  }
];"""

# Replace the PAYMENT_METHODS array
payment_methods_pattern = r"const PAYMENT_METHODS = \[[^\]]+\];"
content = re.sub(payment_methods_pattern, payment_methods_new, content, flags=re.DOTALL)

# Replace m.logos with m.badges in the rendering
content = content.replace(
    "{m.logos && m.logos.length > 0 && (",
    "{m.badges && m.badges.length > 0 && ("
)
content = content.replace(
    "{m.logos.map((src, i) => <LogoBadge key={i} src={src} alt=\"Payment\" />)}",
    "{m.badges.map((badge, i) => <PaymentBadge key={i} {...badge} />)}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(content)

print("SUCCESS: Applied colored badges!")
