with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(183, 200):
    print(f"{i+1}: {lines[i].rstrip()}")
