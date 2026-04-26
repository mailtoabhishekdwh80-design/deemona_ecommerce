with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    "style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid #ddd', fle",
    "style={{ width: 130, height: 130, objectFit: 'cover', borderRadius: 8, border: '1px solid #ddd', fle"
)

# Also increase the product name font size
code = code.replace(
    "<p style={{ fontSize: 14, fontWeight: 600, color: '#0F1111', margin: '0 0 4px' }}>{order.productName",
    "<p style={{ fontSize: 15, fontWeight: 600, color: '#0F1111', margin: '0 0 6px' }}>{order.productName"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
