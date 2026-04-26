with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 274 - onChange should navigate to category
lines[273] = "          <select value={catFilter} onChange={e => { setCatFilter(e.target.value); if(e.target.value !== 'All') navigate(`/shop/${encodeURIComponent(e.target.value)}`); else navigate('/shop'); }}\n"

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
