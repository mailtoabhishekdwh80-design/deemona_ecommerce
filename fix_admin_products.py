with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix double-nested array
code = code.replace(
    "setProducts(p.data?.products || []);",
    """const rawP = p.data?.products || [];
      setProducts(Array.isArray(rawP[0]) ? rawP[0] : rawP);"""
)
code = code.replace(
    "setTotal(p.data?.pagination?.total || 0);",
    "setTotal(p.data?.pagination?.total || 0);"
)

# Fix categories
code = code.replace(
    "setCategories(c.data || []);",
    """const rawC = c.data || [];
      setCategories(Array.isArray(rawC[0]) ? rawC[0] : rawC);"""
)

# Fix all PascalCase field names to lowercase
replacements = [
    ("p.ProductID", "p.productid"),
    ("p.ImageURLs", "p.imageurls"),
    ("p.Brand", "p.brand"),
    ("p.CategoryName", "p.categoryname"),
    ("p.Price", "p.price"),
    ("p.MRP", "p.mrp"),
    ("p.StockQuantity", "p.stockquantity"),
    ("p.IsActive", "p.isactive"),
    ("p.SKU", "p.sku"),
    ("p.Name", "p.name"),
    ("p.Description", "p.description"),
    ("p.CategoryID", "p.categoryid"),
    ("p.CostPrice", "p.costprice"),
    ("p.Weight", "p.weight"),
    ("p.IsFeatured", "p.isfeatured"),
    ("p.ReorderLevel", "p.reorderlevel"),
    # Edit form
    ("editing, payload", "editing, payload"),
    ("setEditing(p.ProductID)", "setEditing(p.productid)"),
    ("setEditing(p.productid)", "setEditing(p.productid)"),
]
for old, new in replacements:
    code = code.replace(old, new)

# Fix openEdit function
code = code.replace(
    "let imageURL = '';\n    try { const arr = typeof p.ImageURLs === 'string' ? JSON.parse(p.ImageURLs) : p.ImageURLs; imageURL = Arra",
    "let imageURL = '';\n    try { const arr = typeof p.imageurls === 'string' ? JSON.parse(p.imageurls) : p.imageurls; imageURL = Arra"
)
code = code.replace(
    "setForm({ ...p, IsFeatured: !!p.IsFeatured, ImageURL: imageURL });",
    "setForm({ ...p, IsFeatured: !!p.isfeatured, ImageURL: imageURL });"
)
code = code.replace(
    "setEditing(p.ProductID);",
    "setEditing(p.productid);"
)

# Fix image display in table
code = code.replace(
    "const arr = typeof p.ImageURLs === 'string' ? JSON.parse(p.ImageURLs) :",
    "const arr = typeof p.imageurls === 'string' ? JSON.parse(p.imageurls) :"
)
code = code.replace(
    "p.ImageURLs : p.ImageURLs;",
    "p.imageurls : p.imageurls;"
)

# Fix handleDelete
code = code.replace(
    "await Products.remove(id);",
    "await Products.remove(id);"
)

# Fix categories dropdown
code = code.replace(
    "c.CategoryID", "c.categoryid"
)
code = code.replace(
    "c.CategoryName", "c.categoryname"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
