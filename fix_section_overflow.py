with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix Section component to allow overflow for absolute buttons
lines[74] = "  <div style={{ background: '#fff', borderRadius: 4, padding: '20px 20px 16px', marginBottom: 12, border: '1px solid #ddd', overflow: 'visible', position: 'relative' }}>\n"

# Fix the category scroll wrapper - use margin instead of padding for button space
lines[192] = "          <div style={{ position: 'relative', margin: '0 20px' }}>\n"

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
