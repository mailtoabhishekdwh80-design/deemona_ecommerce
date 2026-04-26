with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Replace order-summary section with product image and name
code = code.replace(
    """      <div className="order-summary">
        <p className="item-count">
          {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        </p>
      </div>""",
    """      <div className="order-summary" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0' }}>
        {order.productImage && (
          <img
            src={order.productImage}
            alt={order.productName}
            style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid #ddd', flexShrink: 0 }}
            onError={e => e.target.style.display='none'}
          />
        )}
        <div>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#0F1111', margin: '0 0 4px' }}>{order.productName}</p>
          <p className="item-count" style={{ margin: 0 }}>
            {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>
      </div>"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
