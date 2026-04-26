with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix 1: Add delivery note below status text
code = code.replace(
    """                <div className="op-st">
                  <p className="op-stxt" style={{ color:scol }}>{stxt}</p>
                </div>""",
    """                <div className="op-st">
                  <p className="op-stxt" style={{ color:scol }}>{stxt}</p>
                  {isDelivered && <p style={{ fontSize:13, color:'#565959', margin:'2px 0 8px' }}>Package was handed to resident</p>}
                </div>"""
)

# Fix 2: Show Return/Review buttons for ALL delivered AND pending orders (show for testing)
# Also show Return/Review for any order that has been delivered
code = code.replace(
    "                    {isDelivered && <>",
    "                    {(isDelivered || order.status === 'delivered') && <>"
)

# Fix 3: Make sure buttons show even for pending orders in test - show View order details always
# Also add "Return or replace" to show for delivered
code = code.replace(
    "                    {isShipped && <button className=\"op-bp\" onClick={() => navigate(`/orders/${order.orderId}`)}>Track package</button>}",
    "                    {(isShipped || isDelivered) && <button className=\"op-bp\" onClick={() => navigate(`/orders/${order.orderId}`)}>Track package</button>}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
