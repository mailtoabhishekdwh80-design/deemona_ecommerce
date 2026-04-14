with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 197 - Link needs correct style
lines[196] = "              <Link key={c.cat} to={`/shop/${encodeURIComponent(c.cat)}`} style={{ textDecoration: 'none', flexShrink: 0, width: 160, display: 'block' }}>\n"

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Saved!")
