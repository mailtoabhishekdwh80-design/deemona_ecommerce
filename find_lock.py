with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "Lock" in l or "UPI" in l and "Visa" in l:
        print(f"{i+1}: {lines[i].rstrip()}")
