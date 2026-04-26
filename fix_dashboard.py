with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\extras.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix dashboard query - PostgreSQL GROUP BY and field names
old_dashboard = """router.get('/admin/dashboard', authenticate, adminOnly, wrap(async (req,res) => {
  const [summary,ordersByStatus,topProducts,revenueByCategory] = await Promise.all([
    pool.execute(`SELECT
      (SELECT COUNT(*) FROM Customers WHERE AccountStatus='active') AS TotalCustomers,
      (SELECT COUNT(*) FROM Orders) AS TotalOrders,
      (SELECT COALESCE(SUM(TotalAmount),0) FROM Orders WHERE Status NOT IN ('cancelled','refunded')) AS TotalRevenue,
      (SELECT COUNT(*) FROM Orders WHERE Status='pending') AS PendingOrders,
      (SELECT COALESCE(AVG(TotalAmount),0) FROM Orders WHERE Status NOT IN ('cancelled','refunded')) AS AvgOrderValue,
      (SELECT COUNT(*) FROM Products WHERE StockQuantity<=ReorderLevel AND IsActive=true) AS LowStockItems,
      (SELECT COALESCE(AVG(AverageRating),0) FROM Products WHERE IsActive=true AND ReviewsCount>0) AS AvgRating`),
    pool.execute('SELECT Status,COUNT(*) AS Count FROM Orders GROUP BY Status'),
    pool.execute(`SELECT p.ProductID,p.Name,p.Price,c.CategoryName,SUM(oi.Quantity) AS TotalSold,SUM(oi.Quantity*oi.Unit
                  FROM OrderItems oi INNER JOIN Products p ON p.ProductID=oi.ProductID LEFT JOIN Categories c ON c.Categ
                  INNER JOIN Orders o ON o.OrderID=oi.OrderID WHERE o.Status NOT IN ('cancelled','refunded')
                  GROUP BY p.ProductID ORDER BY Revenue DESC LIMIT 10`),
    pool.execute(`SELECT c.CategoryName,SUM(oi.Quantity*oi.UnitPrice) AS Revenue
                  FROM OrderItems oi INNER JOIN Products p ON p.ProductID=oi.ProductID INNER JOIN Categories c ON c.Cate
                  INNER JOIN Orders o ON o.OrderID=oi.OrderID WHERE o.Status NOT IN ('cancelled','refunded')
                  GROUP BY c.CategoryID ORDER BY Revenue DESC`),
  ]);
  const statusMap = {};
  ordersByStatus[0].forEach(r => { statusMap[r.Status]=r.Count; });
  ok(res, { summary:summary[0][0], ordersByStatus:statusMap, topProducts:topProducts[0], revenueByCategory:revenueByCate
}));"""

new_dashboard = """router.get('/admin/dashboard', authenticate, adminOnly, wrap(async (req,res) => {
  const [summary,ordersByStatus,topProducts,revenueByCategory] = await Promise.all([
    pool.execute(`SELECT
      (SELECT COUNT(*) FROM customers WHERE accountstatus='active') AS totalcustomers,
      (SELECT COUNT(*) FROM orders) AS totalorders,
      (SELECT COALESCE(SUM(totalamount),0) FROM orders WHERE status NOT IN ('cancelled','refunded')) AS totalrevenue,
      (SELECT COUNT(*) FROM orders WHERE status='pending') AS pendingorders,
      (SELECT COALESCE(AVG(totalamount),0) FROM orders WHERE status NOT IN ('cancelled','refunded')) AS avgordervalue,
      (SELECT COUNT(*) FROM products WHERE stockquantity<=reorderlevel AND isactive=true) AS lowstockitems,
      (SELECT COALESCE(AVG(averagerating),0) FROM products WHERE isactive=true AND reviewscount>0) AS avgrating`),
    pool.execute('SELECT status, COUNT(*) AS count FROM orders GROUP BY status'),
    pool.execute(`SELECT p.productid, p.name, p.price, c.categoryname, SUM(oi.quantity) AS totalsold, SUM(oi.quantity*oi.unitprice) AS revenue
                  FROM orderitems oi
                  INNER JOIN products p ON p.productid=oi.productid
                  LEFT JOIN categories c ON c.categoryid=p.categoryid
                  INNER JOIN orders o ON o.orderid=oi.orderid
                  WHERE o.status NOT IN ('cancelled','refunded')
                  GROUP BY p.productid, p.name, p.price, c.categoryname
                  ORDER BY revenue DESC LIMIT 10`),
    pool.execute(`SELECT c.categoryname, SUM(oi.quantity*oi.unitprice) AS revenue
                  FROM orderitems oi
                  INNER JOIN products p ON p.productid=oi.productid
                  INNER JOIN categories c ON c.categoryid=p.categoryid
                  INNER JOIN orders o ON o.orderid=oi.orderid
                  WHERE o.status NOT IN ('cancelled','refunded')
                  GROUP BY c.categoryid, c.categoryname
                  ORDER BY revenue DESC`),
  ]);
  const sumRows = Array.isArray(summary[0]) ? (Array.isArray(summary[0][0]) ? summary[0][0] : summary[0]) : summary;
  const statusRows = Array.isArray(ordersByStatus[0]) ? (Array.isArray(ordersByStatus[0][0]) ? ordersByStatus[0][0] : ordersByStatus[0]) : ordersByStatus;
  const topRows = Array.isArray(topProducts[0]) ? (Array.isArray(topProducts[0][0]) ? topProducts[0][0] : topProducts[0]) : topProducts;
  const catRows = Array.isArray(revenueByCategory[0]) ? (Array.isArray(revenueByCategory[0][0]) ? revenueByCategory[0][0] : revenueByCategory[0]) : revenueByCategory;
  const statusMap = {};
  statusRows.forEach(r => { statusMap[r.status] = r.count; });
  ok(res, { summary: sumRows[0] || {}, ordersByStatus: statusMap, topProducts: topRows, revenueByCategory: catRows });
}));"""

if "admin/dashboard" in code:
    # Find and replace the dashboard route
    import re
    lines = code.split('\n')
    start = None
    for i, l in enumerate(lines):
        if "router.get('/admin/dashboard'" in l:
            start = i
            break
    if start is not None:
        end = start
        brace = 0
        for i in range(start, len(lines)):
            brace += lines[i].count('{') - lines[i].count('}')
            if i > start and brace <= 0:
                end = i
                break
        lines[start:end+1] = new_dashboard.split('\n')
        code = '\n'.join(lines)
        print("Dashboard route replaced!")
    else:
        print("Route not found!")
else:
    print("File issue!")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\extras.js", "w", encoding="utf-8") as f:
    f.write(code)
