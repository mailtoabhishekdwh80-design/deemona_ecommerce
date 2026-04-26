with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

# Replace the stub suppliers endpoints with real ones
code = code.replace(
    """router.get('/inventory/suppliers/all', authenticate, adminOnly, wrap(async (req,res) => {
  ok(res, []); 
}));""",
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
}));

router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  const [result] = await pool.execute(
    `INSERT INTO suppliers(companyname, contactemail, city, gstnumber, leadtimedays)
     VALUES(?, ?, ?, ?, ?) RETURNING supplierid`,
    [companyName, contactEmail || null, city || null, gstNumber || null, leadTimeDays || 7]
  );
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { supplierid: row?.supplierid });
}));"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Added real supplier endpoints!")
