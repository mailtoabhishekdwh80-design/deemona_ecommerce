with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix admin login - rows[0] is the rows array, rows[0][0] is the first row
code = code.replace(
    """    const [rows] = await pool.execute(
      'SELECT AdminID,FirstName,LastName,Email,PasswordHash,Role,IsActive,FailedAttempts,LockedUntil FROM AdminUsers WHE""",
    """    const [adminRows] = await pool.execute(
      'SELECT AdminID,FirstName,LastName,Email,PasswordHash,Role,IsActive,FailedAttempts,LockedUntil FROM AdminUsers WHE"""
)
code = code.replace(
    "    if (!rows.length) return fail(res, 'Invalid credentials', 401);\n    const a = rows[0];",
    "    const rows = Array.isArray(adminRows[0]) ? adminRows[0] : adminRows;\n    if (!rows.length) return fail(res, 'Invalid credentials', 401);\n    const a = rows[0];"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!" if "adminRows" in code else "Pattern not found!")
