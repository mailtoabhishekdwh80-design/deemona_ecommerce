with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Line 195 should have the map - insert it
# Current line 195 is the inner div, we need to add map before it
lines.insert(195, "              {DEAL_CATS.map(c => (\n")
lines.insert(196, "              <Link key={c.cat} to={`/shop/${encodeURIComponent(c.cat)}`} style={{ textDecoration: 'none', flexShrink: 0, width: 160, display: 'block' }}>\n")

# Check where </Link> and ))} are and fix closing
for i in range(195, 215):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
