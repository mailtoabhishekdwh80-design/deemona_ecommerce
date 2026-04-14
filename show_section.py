with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "const Section" in l:
        for j in range(i, min(i+8, len(lines))):
            print(f"{j+1}: {lines[j].rstrip()}")
        break
