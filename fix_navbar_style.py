with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix logo color - should be orange like Amazon
code = code.replace(
    'color: "#fff", fontFamily: "Georgia,serif"',
    'color: "#FF9900", fontFamily: "Georgia,serif"'
)

# Fix category bar - add scroll snap and visible scrollbar behavior
code = code.replace(
    '{ background: "#232F3E", overflowX: "auto", scrollbarWidth: "none" }',
    '{ background: "#232F3E", overflowX: "auto", scrollbarWidth: "none", msOverflowStyle: "none" }'
)

# Fix LangCountrySelector button label - remove "Language" text, show like Amazon
code = code.replace(
    '''          <span style={{ fontSize: 10, color: "rgba(255,255,255,.7)" }}>Language</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{lang} ▾</span>''',
    '''          <span style={{ fontSize: 10, color: "rgba(255,255,255,.7)" }}>{country.label}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{lang} ▾</span>'''
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
