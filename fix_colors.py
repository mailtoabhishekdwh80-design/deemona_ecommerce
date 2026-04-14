with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change search button from orange/yellow to teal
code = code.replace(
    "background: '#FF9900', border: 'none', borderRadius: '0 4px 4px 0'",
    "background: '#00b4d8', border: 'none', borderRadius: '0 4px 4px 0'"
)

# Change logo from orange to white
code = code.replace(
    "'color: \"#FF9900\", fontFamily: \"Georgia,serif\"'",
    "'color: \"#fff\", fontFamily: \"Georgia,serif\"'"
)
code = code.replace(
    'color: "#FF9900", fontFamily: "Georgia,serif"',
    'color: "#fff", fontFamily: "Georgia,serif"'
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
