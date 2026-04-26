with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the GET /products route
for i, line in enumerate(lines):
    if "router.get('/products'" in line or "router.get(\"/products\"" in line:
        print(f"Found products route at line {i+1}")
        for j in range(i, min(i+30, len(lines))):
            print(f"{j+1}: {lines[j].rstrip()[:100]}")
        break
