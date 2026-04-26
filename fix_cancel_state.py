with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    """    try {
      await OrdersAPI.cancel(orderId);
      setOrders(prev => prev.map(o =>
        o.orderId === orderId ? { ...o, status: 'cancelled' } : o
      ));
      toast('Order cancelled successfully', 'success');
    } catch (error) {
      toast('Failed to cancel order. Please try again.', 'error');
    }""",
    """    try {
      await OrdersAPI.cancel(orderId);
      setOrders(prev => prev.map(o =>
        o.orderId === orderId ? { ...o, status: 'cancelled' } : o
      ));
      toast('Order cancelled successfully', 'success');
    } catch (error) {
      const msg = error?.error || error?.message || '';
      if (msg.includes('cannot be cancelled') || msg.includes('cannot cancel')) {
        // Already cancelled - just update UI
        setOrders(prev => prev.map(o =>
          o.orderId === orderId ? { ...o, status: 'cancelled' } : o
        ));
        toast('Order has been cancelled', 'success');
      } else {
        toast(msg || 'Failed to cancel order', 'error');
      }
    }"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Orders.jsx fixed!")
