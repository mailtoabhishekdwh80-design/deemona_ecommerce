with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 150 - replace background color with background image
lines[149] = "        <div style={{ backgroundImage: `url(${b.img})`, backgroundSize: 'cover', backgroundPosition: 'center', minHeight: 400, display: 'flex', alignItems: 'center', position: 'relative' }}>\n"

# Add gradient overlay after line 150
lines[150] = "          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,.75) 0%, rgba(0,0,0,.3) 70%, transparent 100%)' }}/>\n" + lines[150]

# Fix content div to use position relative and single column
lines[151] = "          <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '60px 40px', position: 'relative', zIndex: 1 }}>\n"

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
