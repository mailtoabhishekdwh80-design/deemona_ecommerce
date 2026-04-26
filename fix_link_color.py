with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change linkStyle color from teal to match sign in button color
code = code.replace(
    "const linkStyle = { color: '#007185', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', background: 'none', border: 'none', padding: 0 };",
    "const linkStyle = { color: '#FF9900', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', background: 'none', border: 'none', padding: 0 };"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
