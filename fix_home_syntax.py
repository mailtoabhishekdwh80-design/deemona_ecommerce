with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 27 - quote mismatch
for i, line in enumerate(lines):
    if 'photo-1560343090-f0409e92791a' in line:
        lines[i] = '    { img: "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=1400&h=400&fit=crop", title: "Home Appliances" }\n'
        print(f"Fixed line {i+1}")
        break

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed syntax error!")
