with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix 1: baseURL
code = code.replace(
    'const api = axios.create({ baseURL: "/api" });',
    'const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "https://deemona-api.onrender.com/api" });'
)

# Fix 2: handle double-nested array for inventory
code = code.replace(
    "setInventory(inv.data?.data?.inventory||[]);",
    """const rawInv = inv.data?.data?.inventory || [];
      setInventory(Array.isArray(rawInv[0]) ? rawInv[0] : rawInv);"""
)

# Fix 3: handle double-nested for other endpoints
code = code.replace(
    "setAlerts(alr.data?.data||[]);",
    """const rawAlr = alr.data?.data || [];
      setAlerts(Array.isArray(rawAlr[0]) ? rawAlr[0] : rawAlr);"""
)
code = code.replace(
    "setSuppliers(sup.data?.data||[]);",
    """const rawSup = sup.data?.data || [];
      setSuppliers(Array.isArray(rawSup[0]) ? rawSup[0] : rawSup);"""
)
code = code.replace(
    "setPurchaseOrders(pos.data?.data?.purchaseOrders||[]);",
    """const rawPos = pos.data?.data?.purchaseOrders || pos.data?.data || [];
      setPurchaseOrders(Array.isArray(rawPos[0]) ? rawPos[0] : rawPos);"""
)
code = code.replace(
    "setSuggestions(sug.data?.data?.suggestions||[]);",
    """const rawSug = sug.data?.data?.suggestions || sug.data?.data || [];
      setSuggestions(Array.isArray(rawSug[0]) ? rawSug[0] : rawSug);"""
)

# Fix 4: adjustModal uses ProductID - fix to lowercase
code = code.replace(
    "await req(\"PATCH\",`/inventory/${adjustModal.ProductID}/stock`,{",
    "await req(\"PATCH\",`/inventory/${adjustModal.productid}/stock`,{"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
