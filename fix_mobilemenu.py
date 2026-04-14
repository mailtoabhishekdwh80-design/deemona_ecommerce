with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Replace lines 345-361 with navigate-based mobile menu
new_menu = """      {mobileMenuOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000 }}
          onClick={() => setMobileMenuOpen(false)}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 280, background: "#fff", overflowY: "auto" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px", background: "#232F3E", color: "#fff", fontSize: 16, fontWeight: 700, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              All Categories
              <button onClick={() => setMobileMenuOpen(false)} style={{ background: "none", border: "none", color: "#fff", fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>
            {CATEGORIES.map(cat => (
              <button key={cat}
                onClick={() => { setMobileMenuOpen(false); navigate(`/shop/${encodeURIComponent(cat)}`); }}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "12px 16px", color: "#0F1111", background: "none", border: "none", borderBottom: "1px solid #f5f5f5", fontSize: 14, cursor: "pointer" }}
                onMouseEnter={e => e.currentTarget.style.background = "#f7f8f8"}
                onMouseLeave={e => e.currentTarget.style.background = "none"}
              >{cat}</button>
            ))}
          </div>
        </div>
      )}
"""

lines[344:361] = [new_menu]

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
