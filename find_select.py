with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Find the select/category filter in search bar
import re
# Show the search form area
lines = code.split("\n")
for i, l in enumerate(lines):
    if "catFilter" in l or "select" in l.lower() and "cat" in l.lower():
        print(f"{i+1}: {l[:100]}")
