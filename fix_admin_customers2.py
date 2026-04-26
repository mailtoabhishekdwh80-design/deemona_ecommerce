with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Customers.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix avatar initial and name display - API returns c.name not c.firstname c.lastname
code = code.replace(
    "{c.firstname} {c.lastname}",
    "{c.name || (c.firstname + ' ' + c.lastname)}"
)

# Fix loyaltypoints field
code = code.replace(
    "c.loyaltypoints",
    "c.loyaltypoints || c.LoyaltyPoints || 0"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Customers.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
