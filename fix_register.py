with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix PostgreSQL INSERT - use RETURNING instead of insertId
code = code.replace(
    "    const [result] = await pool.execute(\n      'INSERT INTO Customers(FirstName,LastName,Email,PhoneNumber,PasswordHash,LoyaltyPoints) VALUES(?,?,?,?,?,100)',\n      [firstName, lastName, email, phone||null, hash]\n    );\n    const customerID = result.insertId;\n    const [rows] = await pool.execute('SELECT CustomerID,FirstName,LastName,Email,LoyaltyPoints FROM Customers WHERE Cus",
    "    const [rows] = await pool.execute(\n      'INSERT INTO Customers(FirstName,LastName,Email,PhoneNumber,PasswordHash,LoyaltyPoints) VALUES(?,?,?,?,?,100) RETURNING CustomerID,FirstName,LastName,Email,LoyaltyPoints',\n      [firstName, lastName, email, phone||null, hash]\n    );\n    const [rows2] = [rows];\n    const [rows] = await pool.execute('SELECT CustomerID,FirstName,LastName,Email,LoyaltyPoints FROM Customers WHERE Cus"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
