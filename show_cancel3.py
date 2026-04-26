with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "handleCancelOrder" in l or "OrdersAPI" in l:
        for j in range(max(0,i-1), min(len(lines), i+15)):
            print(f"{j+1}: {lines[j].rstrip()[:110]}")
        print("---")
        break
