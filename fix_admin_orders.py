with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "r", encoding="utf-8") as f:
    code = f.read()

old = """  const [rows] = await pool.execute(
    `SELECT o.*, CONCAT(c.firstname,' ',c.lastname) AS customername, c.email, COUNT(oi.orderitemid) AS itemcount
     FROM orders o INNER JOIN customers c ON c.customerid=o.customerid LEFT JOIN orderitems oi ON oi.orderid=o.orderid
     WHERE ${where.join(' AND ')} GROUP BY o.orderid ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(of"""

new = """  const [rows] = await pool.execute(
    `SELECT o.*, CONCAT(c.firstname,' ',c.lastname) AS customername, c.email, COUNT(oi.orderitemid) AS itemcount
     FROM orders o INNER JOIN customers c ON c.customerid=o.customerid LEFT JOIN orderitems oi ON oi.orderid=o.orderid
     WHERE ${where.join(' AND ')} GROUP BY o.orderid, c.firstname, c.lastname, c.email ORDER BY o.orderdate DESC LIMIT ${Number(limit)} OFFSET ${Number(of"""

code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "c.firstname, c.lastname, c.email" in code else "Pattern not found!")
