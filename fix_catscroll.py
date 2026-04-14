with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Line 193 - change grid to flex scroll
lines[192] = "          <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 12, scrollbarWidth: 'thin', scrollbarColor: '#FF9900 #f0f0f0' }}>\n"

# Line 195 - fix Link width
lines[194] = "              <Link key={c.cat} to={`/shop/${encodeURIComponent(c.cat)}`} style={{ textDecoration: 'none', flexShrink: 0, width: 160, display: 'block' }}>\n"

# Line 196 - fix image container size
lines[195] = "                <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 8, width: 160, height: 160, transition: 'transform .2s' }}\n"

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)

# Verify
for i in range(191, 202):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
