with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix GET suppliers endpoint
code = code.replace(
    """router.get('/inventory/suppliers/all', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(`
    SELECT s.supplierid, s.companyname, s.contactemail, s.city, s.leadtimedays,
           COUNT(p.productid) AS activeproducts
    FROM suppliers s
    LEFT JOIN products p ON p.supplierid = s.supplierid AND p.isactive = true
    WHERE s.isactive = true
    GROUP BY s.supplierid, s.companyname, s.contactemail, s.city, s.leadtimedays
    ORDER BY s.companyname ASC
  `);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);
}));""",
    """router.get('/inventory/suppliers/all', authenticate, adminOnly, wrap(async (req,res) => {
  const [rows] = await pool.execute(`
    SELECT s.supplierid, s.name AS companyname, s.email AS contactemail, s.city,
           COUNT(p.productid) AS activeproducts
    FROM suppliers s
    LEFT JOIN products p ON p.supplierid = s.supplierid AND p.isactive = true
    WHERE s.isactive = true
    GROUP BY s.supplierid, s.name, s.email, s.city
    ORDER BY s.name ASC
  `);
  const actualRows = Array.isArray(rows[0]) ? rows[0] : rows;
  ok(res, actualRows);
}));"""
)

# Fix POST suppliers endpoint
code = code.replace(
    """router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  const [result] = await pool.execute(
    `INSERT INTO suppliers(companyname, contactemail, city, gstnumber, leadtimedays)
     VALUES(?, ?, ?, ?, ?) RETURNING supplierid`,
    [companyName, contactEmail || null, city || null, gstNumber || null, leadTimeDays || 7]
  );
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { supplierid: row?.supplierid });
}));""",
    """router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  const [result] = await pool.execute(
    `INSERT INTO suppliers(name, email, city, phone, address, country)
     VALUES(?, ?, ?, ?, ?, ?) RETURNING supplierid`,
    [companyName, contactEmail || null, city || null, null, null, 'India']
  );
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { supplierid: row?.supplierid });
}));"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier endpoints to match actual table columns!")
