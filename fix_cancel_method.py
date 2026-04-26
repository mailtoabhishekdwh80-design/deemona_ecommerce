with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    "      await axios.post(\n        `${API_URL}/orders/${orderId}/cancel`,",
    "      await axios.patch(\n        `${API_URL}/orders/${orderId}/cancel`,"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
