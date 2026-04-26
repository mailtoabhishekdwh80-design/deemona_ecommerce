with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    'req("GET",`/inventory?sort=${sortBy}&status=${statusFilter}&search=${encodeURIComponent(search)}`),',
    'req("GET",`/inventory?sort=${sortBy}&status=${statusFilter}&search=${encodeURIComponent(search)}&limit=100`),'
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
