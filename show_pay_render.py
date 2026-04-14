with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find payment method render
for i, l in enumerate(lines):
    if "PAYMENT_METHODS.map" in l or "m.icon" in l or "m.badges" in l or "m.logos" in l:
        for j in range(max(0,i-1), min(len(lines), i+12)):
            print(f"{j+1}: {lines[j].rstrip()}")
        print("---")
