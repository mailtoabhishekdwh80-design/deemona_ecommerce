with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "width" in l and ("80" in l or "60" in l or "100" in l) and "image" in l.lower() or "productImage" in l or "order-summary" in l:
        print(f"{i+1}: {lines[i].rstrip()[:110]}")
