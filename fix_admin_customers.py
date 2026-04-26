with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Customers.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix 1: Handle double-nested array from PostgreSQL
code = code.replace(
    "      setCustomers(d.data?.customers || []);",
    """      const raw = d.data?.customers || [];
      setCustomers(Array.isArray(raw[0]) ? raw[0] : raw);"""
)

# Fix 2: Fix all PascalCase field names to lowercase
replacements = [
    ("c.CustomerID", "c.customerid"),
    ("c.FirstName", "c.firstname"),
    ("c.LastName", "c.lastname"),
    ("c.Email", "c.email"),
    ("c.PhoneNumber", "c.phonenumber"),
    ("c.LoyaltyPoints", "c.loyaltypoints"),
    ("c.LoyaltyTier", "c.loyaltytier"),
    ("c.AccountStatus", "c.accountstatus"),
    ("c.RegistrationDate", "c.registrationdate"),
    ("c.Name", "c.name"),
]
for old, new in replacements:
    code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Customers.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
