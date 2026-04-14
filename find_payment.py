with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Total lines: {len(lines)}")
for i, l in enumerate(lines):
    if "payment" in l.lower() or "phone" in l.lower() or "card" in l.lower() or "upi" in l.lower():
        print(f"{i+1}: {l.rstrip()[:100]}")
