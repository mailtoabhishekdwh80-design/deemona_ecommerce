with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Add missing </Section> after line 209 (index 209)
lines.insert(210, "        </Section>\n")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)

# Verify
for i in range(207, 215):
    print(f"{i+1}: {lines[i].rstrip()}")
