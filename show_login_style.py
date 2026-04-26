with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Show login tab section
for i in range(43, 128):
    print(f"{i+1}: {lines[i].rstrip()[:110]}")
