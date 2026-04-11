with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix admin login query - remove non-existent columns
code = code.replace(
    'SELECT AdminID,FirstName,LastName,Email,PasswordHash,Role,IsActive,FailedAttempts,LockedUntil,TwoFactorEnabled,TwoFASecret FROM AdminUsers WHERE Email=?',
    'SELECT AdminID,FirstName,LastName,Email,PasswordHash,Role,IsActive,FailedAttempts,LockedUntil FROM AdminUsers WHERE Email=?'
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
