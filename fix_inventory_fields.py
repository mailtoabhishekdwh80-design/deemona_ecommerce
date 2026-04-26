with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

replacements = [
    ("p.StockStatus", "p.stockstatus"),
    ("p.Brand", "p.brand"),
    ("p.SKU", "p.sku"),
    ("p.CategoryName", "p.categoryname"),
    ("p.StockQuantity", "p.stockquantity"),
    ("p.AvailableQty", "p.availableqty"),
    ("p.ReorderLevel", "p.reorderlevel"),
    ("p.StockValue", "p.stockvalue"),
    ("p.Name", "p.name"),
    ("p.ProductID", "p.productid"),
    ("p.Price", "p.price"),
    ("p.CostPrice", "p.costprice"),
    ("p.UpdatedAt", "p.updatedat"),
    ("p.ReservedQty", "p.reservedqty"),
    ("s.totalSKUs", "s.totalskus"),
    ("s.totalUnits", "s.totalunits"),
    ("s.inStock", "s.instock"),
    ("s.lowStock", "s.lowstock"),
    ("s.outOfStock", "s.outofstock"),
    ("s.totalStockValue", "s.totalstockvalue"),
    # Suppliers
    ("sup.SupplierID", "sup.supplierid"),
    ("sup.CompanyName", "sup.companyname"),
    ("sup.ContactEmail", "sup.contactemail"),
    ("sup.City", "sup.city"),
    ("sup.LeadTimeDays", "sup.leadtimedays"),
    ("sup.ActiveProducts", "sup.activeproducts"),
    # Purchase orders
    ("po.POID", "po.poid"),
    ("po.SupplierName", "po.suppliername"),
    ("po.Status", "po.status"),
    ("po.TotalCost", "po.totalcost"),
    ("po.CreatedAt", "po.createdat"),
    ("po.ExpectedDate", "po.expecteddate"),
    # Suggestions
    ("sg.ProductID", "sg.productid"),
    ("sg.Name", "sg.name"),
    ("sg.SKU", "sg.sku"),
    ("sg.StockQuantity", "sg.stockquantity"),
    ("sg.ReorderLevel", "sg.reorderlevel"),
    ("sg.SuggestedQty", "sg.suggestedqty"),
    ("sg.SupplierName", "sg.suppliername"),
    # Alerts
    ("a.ProductID", "a.productid"),
    ("a.Name", "a.name"),
    ("a.SKU", "a.sku"),
    ("a.StockQuantity", "a.stockquantity"),
    ("a.ReorderLevel", "a.reorderlevel"),
    ("a.StockStatus", "a.stockstatus"),
]

for old, new in replacements:
    code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
