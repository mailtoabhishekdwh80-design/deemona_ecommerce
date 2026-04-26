with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change linkStyle color back to teal for general links
code = code.replace(
    "const linkStyle = { color: '#FF9900', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', background: 'none', border: 'none', padding: 0 };",
    "const linkStyle = { color: '#007185', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', background: 'none', border: 'none', padding: 0 };"
)

# Fix forgot password Sign In link to use yellow gradient like navbar
code = code.replace(
    "                      Remember your password? <button style={linkStyle} onClick={() => setTab('login')}>Sign In</button>",
    "                      Remember your password? <button style={{ background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#111' }} onClick={() => setTab('login')}>Sign In</button>"
)

code = code.replace(
    "                  Remember your password? <button style={linkStyle} onClick={() => navigate('/auth')}>Sign In</button>",
    "                  Remember your password? <button style={{ background: 'linear-gradient(to bottom,#f7dfa5,#f0c14b)', border: '1px solid #a88734', borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#111' }} onClick={() => navigate('/auth')}>Sign In</button>"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
