with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix remaining PascalCase supplier fields in the table
code = code.replace("s.ProductCount||0", "s.productcount || s.activeproducts || 0")
code = code.replace("s.TotalStock||0", "s.totalstock || 0")
code = code.replace("s.StockValue||0", "s.stockvalue || s.totalstockvalue || 0")
code = code.replace("s.LeadTimeDays||7", "s.leadtimedays || 7")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed all supplier field names to lowercase!")
