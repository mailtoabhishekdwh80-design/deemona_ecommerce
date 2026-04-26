with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "r", encoding="utf-8") as f:
    code = f.read()

replacements = [
    ("s.totalRevenue", "s.totalrevenue"),
    ("s.totalOrders", "s.totalorders"),
    ("s.totalCustomers", "s.totalcustomers"),
    ("s.avgOrderValue", "s.avgordervalue"),
    ("s.pendingOrders", "s.pendingorders"),
    ("s.lowStockItems", "s.lowstockitems"),
    ("s.avgRating", "s.avgrating"),
]
for old, new in replacements:
    code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
