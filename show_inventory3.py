with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()
for i in range(130, 200):
    print(f"{i+1}: {lines[i].rstrip()[:110]}")
