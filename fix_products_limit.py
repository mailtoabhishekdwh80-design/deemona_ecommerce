with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Increase limit from 20 to 50
code = code.replace(
    "const LIMIT = 20;",
    "const LIMIT = 50;"
)

# Fix products list call to include pagination
code = code.replace(
    "Products.list({ page, limit: LIMIT, search: search || undefined }),",
    "Products.list({ page, limit: LIMIT, search: search || undefined, sort: 'newest' }),"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Products.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
