with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 378 - remove the "0Value" typo
for i, line in enumerate(lines):
    if "0Value" in line:
        lines[i] = line.replace("s.totalstock || 0Value||0", "s.stockvalue || s.totalstockvalue || 0")
        print(f"Fixed line {i+1}: {lines[i].strip()}")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed syntax error!")
