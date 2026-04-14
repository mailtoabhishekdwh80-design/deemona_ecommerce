with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "Shop by Category" in l or "shopByCategory" in l.lower() or ("grid" in l.lower() and "category" in l.lower()):
        for j in range(max(0,i-2), min(len(lines), i+10)):
            print(f"{j+1}: {lines[j].rstrip()[:100]}")
        print("---")
