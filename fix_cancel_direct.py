with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Replace lines 209-235 with new cancel function
new_cancel = """  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await OrdersAPI.cancel(orderId);
      setOrders(prev => prev.map(o =>
        o.orderId === orderId ? { ...o, status: 'cancelled' } : o
      ));
      toast('Order cancelled successfully', 'success');
    } catch (error) {
      toast('Failed to cancel order. Please try again.', 'error');
    }
  };\n"""

# Find start and end of handleCancelOrder
start = None
end = None
for i, l in enumerate(lines):
    if "const handleCancelOrder" in l:
        start = i
    if start and i > start and "  };" in l:
        end = i
        break

print(f"Found cancel function: lines {start+1} to {end+1}")
lines[start:end+1] = new_cancel.split('\n')
lines = [l + '\n' if not l.endswith('\n') else l for l in lines]

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Fixed!")
