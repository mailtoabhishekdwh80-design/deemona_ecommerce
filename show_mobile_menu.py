with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "mobileMenuOpen" in l or "mobile-open" in l.lower() or "All Categories" in l:
        for j in range(max(0,i-1), min(len(lines), i+8)):
            print(f"{j+1}: {lines[j].rstrip()[:100]}")
        print("---")
