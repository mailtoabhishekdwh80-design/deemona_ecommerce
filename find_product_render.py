with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "productName" in l or "productImage" in l or "product_name" in l or "item_count" in l or "img" in l.lower() and "order" in l.lower():
        print(f"{i+1}: {lines[i].rstrip()[:110]}")
