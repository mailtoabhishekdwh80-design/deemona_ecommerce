with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix all PascalCase field names to lowercase
replacements = [
    ("o.Status", "o.status"),
    ("o.OrderID", "o.orderid"),
    ("o.CustomerName || (o.FirstName + ' ' + o.LastNam", "o.customername || (o.firstname + ' ' + o.lastnam"),
    ("o.Email", "o.email"),
    ("o.ItemCount", "o.itemcount"),
    ("o.TotalAmount", "o.totalamount"),
    ("o.PaymentMethod", "o.paymentmethod"),
    ("o.OrderDate", "o.orderdate"),
    ("STATUS_COLORS[o.Status]", "STATUS_COLORS[o.status]"),
    ("updating === o.OrderID", "updating === o.orderid"),
    ("updateStatus(o.OrderID,", "updateStatus(o.orderid,"),
    ("['delivered','cancelled'].includes(o.Status)", "['delivered','cancelled'].includes(o.status)"),
]

for old, new in replacements:
    code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
