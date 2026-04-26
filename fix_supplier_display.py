with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Find where suppliers are set and fix double-nested array
code = code.replace(
    "const rawSuppliers = sup.data?.data || [];",
    """const rawSuppliers = sup.data?.data || [];
      const actualSuppliers = Array.isArray(rawSuppliers[0]) ? rawSuppliers[0] : rawSuppliers;"""
)

code = code.replace(
    "setSuppliers(Array.isArray(rawSuppliers[0]) ? rawSuppliers[0] : rawSuppliers);",
    "setSuppliers(actualSuppliers);"
)

# If that pattern doesn't exist, try this
if "actualSuppliers" not in code:
    # Find the setSuppliers line in loadAll function
    import re
    pattern = r"(const rawSuppliers = sup\.data\?\.data \|\| \[\];)\s+(setSuppliers\(Array\.isArray\(rawSuppliers\[0\]\) \? rawSuppliers\[0\] : rawSuppliers\);)"
    replacement = r"\1\n      const actualSuppliers = Array.isArray(rawSuppliers[0]) ? rawSuppliers[0] : rawSuppliers;\n      \2"
    code = re.sub(pattern, replacement, code)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier double-nested array!")
