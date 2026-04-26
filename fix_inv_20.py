with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change limit from 100 to 20
code = code.replace("&limit=100&page=", "&limit=20&page=")

# Verify pagination was added
if "totalPages" not in code:
    print("Pagination NOT added - will add it now")
    # Add state
    code = code.replace(
        "const [adjustModal, setAdjustModal] = useState(null);",
        """const [adjustModal, setAdjustModal] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);"""
    )
    # Update data handler
    code = code.replace(
        "setInventory(Array.isArray(rawInv[0]) ? rawInv[0] : rawInv);",
        """setInventory(Array.isArray(rawInv[0]) ? rawInv[0] : rawInv);
      setTotalPages(inv.data?.data?.pagination?.pages || 1);"""
    )
    # Add dependency
    code = code.replace(
        "},[search,statusFilter,sortBy]);",
        "},[page,search,statusFilter,sortBy]);\n\n  useEffect(() => { setPage(1); }, [search, statusFilter, sortBy]);"
    )
else:
    print("Pagination state already exists")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Updated limit to 20!")
