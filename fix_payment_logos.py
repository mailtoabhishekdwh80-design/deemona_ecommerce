with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace logos with working CDN URLs + fallback emoji
old_logos_section = """  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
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
    logos: [] },"""

new_logos_section = """  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',
    logos: [
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-phonepe-logo-icon-download-in-svg-png-gif-file-formats--technology-social-media-vol-3-pack-logos-icons-3029259.png', alt: 'PhonePe', emoji: '📱' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-google-pay-logo-icon-download-in-svg-png-gif-file-formats--gpay-payment-brand-pack-logos-icons-1449125.png', alt: 'GPay', emoji: '💳' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-paytm-logo-icon-download-in-svg-png-gif-file-formats--technology-social-media-vol-3-pack-logos-icons-3029344.png', alt: 'Paytm', emoji: '💰' },
    ]},
  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',
    logos: [
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-visa-logo-icon-download-in-svg-png-gif-file-formats--credit-card-payment-brand-pack-logos-icons-226016.png', alt: 'Visa', emoji: '💳' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-mastercard-logo-icon-download-in-svg-png-gif-file-formats--credit-card-payment-brand-pack-logos-icons-226024.png', alt: 'Mastercard', emoji: '💳' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-american-express-logo-icon-download-in-svg-png-gif-file-formats--amex-credit-card-payment-brand-pack-logos-icons-226003.png', alt: 'Amex', emoji: '💳' },
    ]},
  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',
    logos: [
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-visa-logo-icon-download-in-svg-png-gif-file-formats--credit-card-payment-brand-pack-logos-icons-226016.png', alt: 'Visa', emoji: '💳' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-mastercard-logo-icon-download-in-svg-png-gif-file-formats--credit-card-payment-brand-pack-logos-icons-226024.png', alt: 'Mastercard', emoji: '💳' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-rupay-logo-icon-download-in-svg-png-gif-file-formats--payment-brand-pack-logos-icons-226033.png', alt: 'RuPay', emoji: '🏦' },
    ]},
  { value: 'net_banking', label: 'Net Banking', desc: 'SBI, HDFC, ICICI & all banks',
    logos: [
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-sbi-logo-icon-download-in-svg-png-gif-file-formats--state-bank-india-brand-pack-logos-icons-498615.png', alt: 'SBI', emoji: '🏦' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-hdfc-logo-icon-download-in-svg-png-gif-file-formats--bank-brand-pack-logos-icons-498619.png', alt: 'HDFC', emoji: '🏦' },
      { src: 'https://cdn.iconscout.com/icon/free/png-256/free-icici-logo-icon-download-in-svg-png-gif-file-formats--bank-brand-pack-logos-icons-498617.png', alt: 'ICICI', emoji: '🏦' },
    ]},
  { value: 'cod', label: 'Cash on Delivery', desc: '+₹29 handling fee applies',
    logos: [] },"""

code = code.replace(old_logos_section, new_logos_section)

# Fix logo rendering to show emoji fallback when image fails
code = code.replace(
    """                          {m.logos.map(logo => (
                            <img key={logo.alt} src={logo.src} alt={logo.alt}
                              style={{ height: 22, maxWidth: 50, objectFit: 'contain', filter: 'grayscale(20%)' }}
                              onError={e => { e.target.style.display='none'; }}
                            />
                          ))}""",
    """                          {m.logos.map(logo => (
                            <div key={logo.alt} style={{ display:'flex', alignItems:'center', justifyContent:'center', background:'#f5f5f5', borderRadius:6, padding:'3px 8px', border:'1px solid #eee', minWidth:40, height:28 }}>
                              <img src={logo.src} alt={logo.alt}
                                style={{ height: 20, maxWidth: 48, objectFit: 'contain' }}
                                onError={e => { e.target.replaceWith(Object.assign(document.createElement('span'), {textContent: logo.emoji || logo.alt, style: 'font-size:12px;font-weight:600;color:#333'})); }}
                              />
                            </div>
                          ))}"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
