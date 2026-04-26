with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Remove old SVG constants
import re
code = re.sub(r"const PHONEPE_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const GPAY_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const PAYTM_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const UPI_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const VISA_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const MC_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const AMEX_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)
code = re.sub(r"const RUPAY_SVG = .*?</svg>`;\n", "", code, flags=re.DOTALL)

# Remove old LogoBadge component
code = re.sub(r"const LogoBadge = .*?\);", "", code, flags=re.DOTALL)

# Add new payment logos and components after imports
import_end = code.find("// Payment methods")
if import_end == -1:
    import_end = code.find("const PAYMENT_METHODS")

new_logos = """
// Payment method logos - Real images
const PAYMENT_LOGOS = {
  phonepe: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/PhonePe_Logo.png/320px-PhonePe_Logo.png",
  gpay: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Google_Pay_Logo.svg/512px-Google_Pay_Logo.svg.png",
  paytm: "https://upload.wikimedia.org/wikipedia/commons/2/24/Paytm_Logo_%28standalone%29.svg",
  upi: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/UPI-Logo-vector.svg/512px-UPI-Logo-vector.svg.png",
  visa: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/512px-Visa_Inc._logo.svg.png",
  mastercard: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/512px-Mastercard-logo.svg.png",
  rupay: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/RuPay.svg/512px-RuPay.svg.png",
  amex: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/American_Express_logo_%282018%29.svg/512px-American_Express_logo_%282018%29.svg.png",
  cod: "https://cdn-icons-png.flaticon.com/512/4829/4829692.png"
};

const LogoBadge = ({ src, alt }) => (
  <img 
    src={src} 
    alt={alt}
    style={{
      height: 24,
      maxWidth: 60,
      objectFit: 'contain',
      margin: '0 6px'
    }}
    onError={(e) => e.target.style.display = 'none'}
  />
);

"""

code = code[:import_end] + new_logos + code[import_end:]

# Update PAYMENT_METHODS array
old_methods = re.search(r"const PAYMENT_METHODS = \[.*?\];", code, re.DOTALL)
if old_methods:
    new_methods = """const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    logos: [PAYMENT_LOGOS.phonepe, PAYMENT_LOGOS.gpay, PAYMENT_LOGOS.paytm, PAYMENT_LOGOS.upi] },
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    logos: [PAYMENT_LOGOS.visa, PAYMENT_LOGOS.mastercard, PAYMENT_LOGOS.amex, PAYMENT_LOGOS.rupay] },
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    logos: [PAYMENT_LOGOS.visa, PAYMENT_LOGOS.mastercard, PAYMENT_LOGOS.rupay] },
  { value: 'netbanking', label: 'Net Banking', desc: 'All Indian banks', logos: [] },
  { value: 'cod', label: 'Cash on Delivery', desc: 'Pay when you receive', logos: [PAYMENT_LOGOS.cod] }
];"""
    code = code.replace(old_methods.group(0), new_methods)

# Update the logos rendering in payment method options
code = re.sub(
    r"<LogoBadge key={i} svg={logo} />",
    "<LogoBadge key={i} src={logo} alt=\"Payment method\" />",
    code
)

# Update bottom logos section
code = re.sub(
    r"\{?\[UPI_SVG, VISA_SVG, MC_SVG, RUPAY_SVG\]\.map\(\(svg, i\) => <LogoBadge key={i} svg={svg} />\)\}?",
    "{[PAYMENT_LOGOS.upi, PAYMENT_LOGOS.visa, PAYMENT_LOGOS.mastercard, PAYMENT_LOGOS.rupay].map((src, i) => <LogoBadge key={i} src={src} alt=\"Payment\" />)}",
    code
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Replaced with real payment logos!")
