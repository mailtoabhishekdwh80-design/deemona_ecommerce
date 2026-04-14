with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix category bar to show ALL categories with visible scrollbar
code = code.replace(
    '''      {/* Category Bar */}
      <div style={{ background: "#232F3E", overflowX: "auto", scrollbarWidth: "none", msOverflowStyle: "none" }}>
        <div style={{ display: "flex", gap: 0, padding: "0 12px", maxWidth: 1400, margin: "0 auto" }}>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", color: "#fff", background: "none", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>
            ☰ All
          </button>
          {CATEGORIES.slice(0, 18).map(cat => (
            <Link key={cat} to={`/shop/${encodeURIComponent(cat)}`}
              style={{ padding: "8px 10px", color: "#fff", textDecoration: "none", fontSize: 13, whiteSpace: "nowrap", borderRadius: 4 }}
              onMouseEnter={e => e.currentTarget.style.border = "1px solid #fff"}
              onMouseLeave={e => e.currentTarget.style.border = "none"}
            >{cat}</Link>
          ))}
        </div>
      </div>''',
    '''      {/* Category Bar */}
      <div style={{ background: "#232F3E", overflowX: "auto" }}
        className="cat-scroll-bar">
        <style>{`.cat-scroll-bar::-webkit-scrollbar{height:3px}.cat-scroll-bar::-webkit-scrollbar-track{background:#232F3E}.cat-scroll-bar::-webkit-scrollbar-thumb{background:#888;border-radius:4px}`}</style>
        <div style={{ display: "flex", gap: 0, padding: "0 8px", width: "max-content" }}>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", color: "#fff", background: "none", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", flexShrink: 0 }}>
            ☰ All
          </button>
          {CATEGORIES.map(cat => (
            <Link key={cat} to={`/shop/${encodeURIComponent(cat)}`}
              style={{ padding: "8px 10px", color: "#fff", textDecoration: "none", fontSize: 13, whiteSpace: "nowrap", flexShrink: 0, display: "block" }}
              onMouseEnter={e => { e.currentTarget.style.outline = "1px solid #fff"; e.currentTarget.style.borderRadius = "3px"; }}
              onMouseLeave={e => { e.currentTarget.style.outline = "none"; }}
            >{cat}</Link>
          ))}
        </div>
      </div>'''
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
