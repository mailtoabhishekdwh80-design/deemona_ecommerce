with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(343, 368):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
