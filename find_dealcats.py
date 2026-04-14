with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Check if DEAL_CATS.map is there
for i, l in enumerate(lines):
    if "DEAL_CATS" in l:
        print(f"{i+1}: {l.rstrip()[:100]}")
