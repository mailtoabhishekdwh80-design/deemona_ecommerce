with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix lines 344-361 - replace entire mobile menu with navigate-based approach
for i, l in enumerate(lines):
    if "Mobile Menu" in l and "/*" in l:
        start = i
        print(f"Found at line {i+1}")
        break

for i in range(344, 362):
    print(f"{i+1}: {lines[i].rstrip()[:80]}")
