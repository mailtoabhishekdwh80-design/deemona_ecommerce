with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "shipTo" in l or "itemCount" in l or "order.product" in l or "order.image" in l or "src={" in l:
        print(f"{i+1}: {lines[i].rstrip()[:110]}")
