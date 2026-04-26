with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix POST - RETURNING doesn't work with pool.execute, need to query separately
code = code.replace(
    """router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  const [result] = await pool.execute(
    `INSERT INTO suppliers(name, email, city, phone, address, country)
     VALUES(?, ?, ?, ?, ?, ?) RETURNING supplierid`,
    [companyName, contactEmail || null, city || null, null, null, 'India']
  );
  const row = Array.isArray(result[0]) ? result[0][0] : result[0];
  ok(res, { supplierid: row?.supplierid });
}));""",
    """router.post('/inventory/suppliers', authenticate, adminOnly, wrap(async (req,res) => {
  const { companyName, contactEmail, city, gstNumber, leadTimeDays } = req.body;
  await pool.execute(
    `INSERT INTO suppliers(name, email, city, phone, address, country, isactive)
     VALUES(?, ?, ?, ?, ?, ?, ?)`,
    [companyName, contactEmail || null, city || null, null, null, 'India', true]
  );
  ok(res, { success: true, message: 'Supplier created' });
}));"""
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier POST to not use RETURNING!")
