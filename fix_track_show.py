with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Show Track package for all non-cancelled orders
code = code.replace(
    "                  {(isShipped || isDelivered) && (",
    "                  {!['cancelled'].includes(order.status) && ("
)

# Make isActive include all pending states for "View or edit" button visibility
code = code.replace(
    "          const isActive    = ['pending','confirmed','processing','shipped'].includes(order.status);",
    "          const isActive    = ['pending','confirmed','processing'].includes(order.status);"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("JSX fixed!")
