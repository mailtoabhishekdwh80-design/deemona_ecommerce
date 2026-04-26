with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\App.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add ProductDetail import
if "ProductDetail" not in code:
    code = code.replace(
        "const Product     = lazy(() => import('./pages/Product.jsx'));",
        """const Product     = lazy(() => import('./pages/Product.jsx'));
const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'));"""
    )
    
    # Add route
    code = code.replace(
        '<Route path="/product/:id"  element={<Product />} />',
        """<Route path="/product/:id"  element={<Product />} />
            <Route path="/products/:id"  element={<ProductDetail />} />"""
    )
    print("Added ProductDetail route!")
else:
    print("ProductDetail already exists")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\App.jsx", "w", encoding="utf-8") as f:
    f.write(code)
