with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix the products extraction - API returns {data: {products: [...], pagination: {...}}}
code = code.replace(
    """const prodsData = res.data?.data || res.data || [];
        const actualProds = Array.isArray(prodsData) ? prodsData : (Array.isArray(prodsData[0]) ? prodsData[0] : []);
        
        console.log("Processed products:", actualProds.length, actualProds);
        setProducts(actualProds);""",
    """const prodsData = res.data?.data?.products || res.data?.products || [];
        console.log("Processed products:", prodsData.length, prodsData);
        setProducts(prodsData);"""
)

# Also fix imageurl - API returns imageurls (plural) as JSON string array
code = code.replace(
    'src={p.imageurl || "https://via.placeholder.com/300"}',
    'src={p.imageurls ? JSON.parse(p.imageurls)[0] : (p.imageurl || "https://via.placeholder.com/300")}'
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed products data extraction!")
