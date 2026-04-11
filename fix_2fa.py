with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix TwoFAEnabled -> TwoFactorEnabled in admin login query
code = code.replace("TwoFAEnabled", "TwoFactorEnabled")
code = code.replace("twofaenabled", "twofactorenabled")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed auth.js!")
