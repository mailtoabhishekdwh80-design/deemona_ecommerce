with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add product name and image to the formatted orders
code = code.replace(
    "        deliveryNote: order.delivery_note,\n        trackingAvailable: order.order_status !== 'pending',\n        itemCount: order.item_count || 0",
    """        deliveryNote: order.delivery_note,
        trackingAvailable: order.order_status !== 'pending',
        itemCount: parseInt(order.itemcount || order.item_count || 0),
        productName: order.firstproductname || order.product_name || 'Order Items',
        productImage: (() => {
          try {
            const imgs = JSON.parse(order.firstimageurls || '[]');
            return Array.isArray(imgs) ? imgs[0] : imgs;
          } catch { return null; }
        })()"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed mapping!")
