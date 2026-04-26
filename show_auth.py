with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(0, 30):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
