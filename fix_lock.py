with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 278 - [Lock] -> lock emoji
lines[277] = lines[277].replace("[Lock] Pay", "🔒 Pay")

# Fix line 282 - plain text badges -> colored badges
lines[281] = """              {[
                {text:'UPI',color:'#ff6b00'},{text:'Visa',color:'#1a1f71'},
                {text:'Mastercard',color:'#eb001b'},{text:'RuPay',color:'#1a6634'}
              ].map(p => <span key={p.text} style={{ fontSize:10, padding:'3px 8px', background:p.color, borderRadius:4, color:'#fff', fontWeight:700, letterSpacing:'0.5px' }}>{p.text}</span>)}\n"""

# Fix line 285 - [Lock] -> lock emoji
lines[284] = lines[284].replace("[Lock]", "🔒")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
