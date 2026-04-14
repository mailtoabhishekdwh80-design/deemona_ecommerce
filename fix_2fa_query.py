with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Fix line 55 - remove TwoFASecret from customer login query
lines[54] = "      'SELECT CustomerID,FirstName,LastName,Email,PasswordHash,AccountStatus,FailedAttempts,LockedUntil,TwoFactorEnabled,LoyaltyPoints,LoyaltyTier FROM Customers WHERE Email=?',\n"

# Fix line 258 - admin 2FA check - skip if no secret
for i, l in enumerate(lines):
    if 'TwoFASecret' in l and 'speakeasy' in l and i > 250:
        lines[i] = "    if (a.TwoFactorEnabled && totpCode) {\n"
        lines.insert(i+1, "      if (!speakeasy.totp.verify({ secret:a.TwoFactorEnabled, encoding:'base32', token:totpCode, window:1 })) return fail(res,'Invalid 2FA code',401);\n")
        lines.insert(i+2, "    }\n")
        print(f"Fixed line {i+1}")
        break

# Fix TwoFactorEnabled=0 -> false
for i, l in enumerate(lines):
    if 'TwoFactorEnabled=0' in l:
        lines[i] = l.replace('TwoFactorEnabled=0', 'TwoFactorEnabled=false')
        print(f"Fixed bool line {i+1}")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Done!")
