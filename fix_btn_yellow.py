with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change main Sign In button from orange to yellow gradient like navbar
code = code.replace(
    "const btnStyle = { width: '100%', padding: '11px', background: '#FF9900', border: 'none', borderRadius: 6, fontSize: 15, fontWeight: 700, cursor: 'pointer', color: '#111' };",
    "const btnStyle = { width: '100%', padding: '11px', background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 6, fontSize: 15, fontWeight: 700, cursor: 'pointer', color: '#111' };"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
