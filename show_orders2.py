with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the formattedOrders map section
for i in range(45, 80):
    print(f"{i+1}: {lines[i].rstrip()[:110]}")
