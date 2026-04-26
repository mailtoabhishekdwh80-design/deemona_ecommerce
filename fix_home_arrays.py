with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix categories data extraction - handle nested response
code = code.replace(
    "setCategories(cats.data?.data?.slice(0, 8) || []);",
    """const catsData = cats.data?.data || cats.data || [];
        const actualCats = Array.isArray(catsData) ? catsData : (Array.isArray(catsData[0]) ? catsData[0] : []);
        setCategories(actualCats.slice(0, 8));"""
)

# Also fix products extraction
code = code.replace(
    "setProducts(prods.data?.data || []);",
    """const prodsData = prods.data?.data || prods.data || [];
        const actualProds = Array.isArray(prodsData) ? prodsData : (Array.isArray(prodsData[0]) ? prodsData[0] : []);
        setProducts(actualProds);"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed array handling!")
