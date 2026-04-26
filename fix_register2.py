with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Replace lines 33-38 with PostgreSQL RETURNING syntax
lines[32] = "    const [rows] = await pool.execute(\n"
lines[33] = "      'INSERT INTO Customers(FirstName,LastName,Email,PhoneNumber,PasswordHash,LoyaltyPoints) VALUES(?,?,?,?,?,100) RETURNING CustomerID,FirstName,LastName,Email,LoyaltyPoints',\n"
lines[34] = "      [firstName, lastName, email, phone||null, hash]\n"
lines[35] = "    );\n"
lines[36] = "    // rows[0] has the inserted customer from RETURNING\n"
lines[37] = "    const customer = rows[0];\n"

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.writelines(lines)

# Verify
for i in range(30, 48):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
