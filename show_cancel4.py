with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "handleCancelOrder" in l:
        for j in range(i, min(len(lines), i+20)):
            print(f"{j+1}: {lines[j].rstrip()[:110]}")
        print("---")
