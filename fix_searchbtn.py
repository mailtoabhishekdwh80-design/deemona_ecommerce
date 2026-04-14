with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix search button color - line 296
lines[295] = lines[295].replace('background: "#FF9900"', 'background: "linear-gradient(135deg,#00b4d8,#7209b7)"')

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed! Line 296:", lines[295].rstrip()[:80])
