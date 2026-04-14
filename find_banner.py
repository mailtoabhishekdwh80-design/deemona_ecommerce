with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "minHeight" in l and ("360" in l or "400" in l or "banner" in l.lower() or "b.bg" in l or "b.img" in l):
        for j in range(max(0,i-1), min(len(lines), i+8)):
            print(f"{j+1}: {lines[j].rstrip()}")
        print("---")
