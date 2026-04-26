with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix field names in supplier table display
code = code.replace("s.CompanyName", "s.companyname || s.name")
code = code.replace("s.City", "s.city")
code = code.replace("s.ContactEmail", "s.contactemail || s.email")
code = code.replace("s.SupplierID", "s.supplierid")
code = code.replace("s.ActiveProducts", "s.activeproducts || s.productcount || 0")
code = code.replace("s.TotalStock", "s.totalstock || 0")
code = code.replace("s.StockValue", "s.stockvalue || s.totalstockvalue || 0")
code = code.replace("s.LeadTimeDays", "s.leadtimedays || 7")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier field names to lowercase!")
