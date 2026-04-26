with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix the column names to match actual database schema
# Database has: supplierid, name, email, phone, address, city, country, isactive, createdat

# Fix SELECT in GET /suppliers/all
code = code.replace(
    "SELECT * FROM Suppliers WHERE IsActive=true",
    "SELECT supplierid, name AS companyname, email AS contactemail, city, phone, country, isactive, createdat FROM suppliers WHERE isactive=true"
)

# Fix SELECT in GET /suppliers/:id
code = code.replace(
    "'SELECT * FROM Suppliers WHERE SupplierID=? AND IsActive=true'",
    "'SELECT supplierid, name AS companyname, email AS contactemail, city, phone, country, isactive, createdat FROM suppliers WHERE supplierid=? AND isactive=true'"
)

# Fix INSERT in POST /suppliers
old_insert = """INSERT INTO Suppliers
        (CompanyName, ContactName, ContactEmail, ContactPhone,
         Address, City, State, Country, GSTNumber, LeadTimeDays, IsActive)"""
new_insert = """INSERT INTO suppliers
        (name, email, phone, address, city, country, isactive)"""

code = code.replace(old_insert, new_insert)

# Fix VALUES
old_values = "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
new_values = "VALUES(?, ?, ?, ?, ?, ?, ?)"
code = code.replace(old_values, new_values)

# Fix the parameters array - need to find and replace the entire params line
import re
# Find the supplier POST section and fix params
pattern = r"(\[companyName, contactName, contactEmail, contactPhone,\s+address, city, state, country, gstNumber, leadTimeDays, true\])"
replacement = "[companyName, contactEmail || null, contactPhone || null, address || null, city || null, country || 'India', true]"
code = re.sub(pattern, replacement, code, flags=re.DOTALL)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier column names in inventory.js!")
