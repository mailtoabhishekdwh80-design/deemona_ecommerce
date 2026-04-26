with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add console.log to navigate click
code = code.replace(
    "onClick={() => { setMobileMenuOpen(false); navigate(`/shop/${encodeURIComponent(cat)}`); }}",
    "onClick={() => { console.log('Navigating to:', `/shop/${encodeURIComponent(cat)}`); setMobileMenuOpen(false); navigate(`/shop/${encodeURIComponent(cat)}`); }}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "Navigating to:" in open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx").read() else "Pattern not found!")
