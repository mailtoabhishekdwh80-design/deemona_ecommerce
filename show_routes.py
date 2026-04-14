with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\App.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "shop" in l.lower() or "route" in l.lower():
        print(f"{i+1}: {lines[i].rstrip()[:100]}")
