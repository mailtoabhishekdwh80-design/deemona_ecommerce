with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix response data path and field names
code = code.replace(
    "const formattedOrders = response.data.orders.map(order => ({",
    "const formattedOrders = (response.data.data?.orders || response.data.orders || []).map(order => ({"
)

code = code.replace(
    "        orderId: order.order_id,",
    "        orderId: order.orderid || order.order_id || order.OrderID,"
)
code = code.replace(
    "        orderDate: new Date(order.order_date).toLocaleDateString('en-IN', {",
    "        orderDate: new Date(order.orderdate || order.order_date || order.OrderDate).toLocaleDateString('en-IN', {"
)
code = code.replace(
    "        total: parseFloat(order.total_amount),",
    "        total: parseFloat(order.totalamount || order.total_amount || order.TotalAmount || 0),"
)
code = code.replace(
    "        shipTo: order.customer_name || 'Customer',",
    "        shipTo: order.customername || order.customer_name || 'Customer',"
)
code = code.replace(
    "        status: getOrderStatus(order.order_status),",
    "        status: getOrderStatus(order.status || order.order_status || order.Status),"
)
code = code.replace(
    "        deliveryDate: order.delivery_date ?",
    "        deliveryDate: (order.estimateddeliverydate || order.delivery_date) ?"
)
code = code.replace(
    "          new Date(order.delivery_date).toLocaleDateString('en-IN', {",
    "          new Date(order.estimateddeliverydate || order.delivery_date).toLocaleDateString('en-IN', {"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
