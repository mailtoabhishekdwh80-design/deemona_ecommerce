with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "FF9900" in l or "search" in l.lower() and "button" in l.lower():
        print(f"{i+1}: {l.rstrip()[:120]}")
