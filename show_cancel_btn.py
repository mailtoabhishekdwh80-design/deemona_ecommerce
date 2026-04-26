with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "cancel" in l.lower() or "Cancel" in l:
        print(f"{i+1}: {lines[i].rstrip()[:110]}")
