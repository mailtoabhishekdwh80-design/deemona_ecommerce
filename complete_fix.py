with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find where PAYMENT_LOGOS starts and remove it completely
new_lines = []
skip_payment_logos = False
skip_logobadge = False

for i, line in enumerate(lines):
    # Skip PAYMENT_LOGOS block
    if "const PAYMENT_LOGOS = {" in line:
        skip_payment_logos = True
        # Insert PaymentBadge component instead
        new_lines.append("const PaymentBadge = ({ name, color, bgColor }) => (\n")
        new_lines.append("  <div style={{\n")
        new_lines.append("    display: 'inline-flex',\n")
        new_lines.append("    alignItems: 'center',\n")
        new_lines.append("    padding: '4px 10px',\n")
        new_lines.append("    backgroundColor: bgColor || '#f5f5f5',\n")
        new_lines.append("    border: '1px solid #ddd',\n")
        new_lines.append("    borderRadius: 4,\n")
        new_lines.append("    fontSize: 11,\n")
        new_lines.append("    fontWeight: 'bold',\n")
        new_lines.append("    color: color || '#333',\n")
        new_lines.append("    margin: '0 4px',\n")
        new_lines.append("    minWidth: 50,\n")
        new_lines.append("    justifyContent: 'center'\n")
        new_lines.append("  }}>\n")
        new_lines.append("    {name}\n")
        new_lines.append("  </div>\n")
        new_lines.append(");\n\n")
        continue
    
    if skip_payment_logos and "};" in line:
        skip_payment_logos = False
        continue
    
    if skip_payment_logos:
        continue
    
    # Skip LogoBadge component
    if "const LogoBadge = " in line:
        skip_logobadge = True
        continue
    
    if skip_logobadge and ");" in line:
        skip_logobadge = False
        continue
    
    if skip_logobadge:
        continue
    
    # Replace PAYMENT_METHODS
    if "const PAYMENT_METHODS = [" in line:
        new_lines.append("const PAYMENT_METHODS = [\n")
        new_lines.append("  { value: 'upi', label: 'UPI', desc: 'PhonePe, GPay, Paytm & more',\n")
        new_lines.append("    badges: [\n")
        new_lines.append("      { name: 'PhonePe', color: '#fff', bgColor: '#5f259f' },\n")
        new_lines.append("      { name: 'GPay', color: '#1a73e8', bgColor: '#fff' },\n")
        new_lines.append("      { name: 'Paytm', color: '#fff', bgColor: '#00b9f5' },\n")
        new_lines.append("      { name: 'UPI', color: '#ff6600', bgColor: '#fff' }\n")
        new_lines.append("    ] },\n")
        new_lines.append("  { value: 'credit_card', label: 'Credit Card', desc: 'Visa, Mastercard, Amex, RuPay',\n")
        new_lines.append("    badges: [\n")
        new_lines.append("      { name: 'VISA', color: '#fff', bgColor: '#1a1f71' },\n")
        new_lines.append("      { name: 'Mastercard', color: '#fff', bgColor: '#eb001b' },\n")
        new_lines.append("      { name: 'AMEX', color: '#fff', bgColor: '#006fcf' },\n")
        new_lines.append("      { name: 'RuPay', color: '#fff', bgColor: '#097939' }\n")
        new_lines.append("    ] },\n")
        new_lines.append("  { value: 'debit_card', label: 'Debit Card', desc: 'All bank debit cards accepted',\n")
        new_lines.append("    badges: [\n")
        new_lines.append("      { name: 'VISA', color: '#fff', bgColor: '#1a1f71' },\n")
        new_lines.append("      { name: 'Mastercard', color: '#fff', bgColor: '#eb001b' },\n")
        new_lines.append("      { name: 'RuPay', color: '#fff', bgColor: '#097939' }\n")
        new_lines.append("    ] },\n")
        new_lines.append("  { value: 'netbanking', label: 'Net Banking', desc: 'All Indian banks', badges: [] },\n")
        new_lines.append("  { value: 'cod', label: 'Cash on Delivery', desc: 'Pay when you receive', badges: [] }\n")
        new_lines.append("];\n")
        
        # Skip until end of old PAYMENT_METHODS
        j = i + 1
        while j < len(lines) and "];" not in lines[j]:
            j += 1
        # Skip the closing ];
        lines = lines[:i] + lines[j+1:]
        break
    
    new_lines.append(line)

# Combine remaining lines
final_content = ''.join(new_lines + lines[len(new_lines):])

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(final_content)

print("COMPLETE REPLACEMENT DONE!")
