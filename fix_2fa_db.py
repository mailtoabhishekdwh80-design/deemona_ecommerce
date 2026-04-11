with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    "  twofahenabled:'TwoFAEnabled',",
    "  twofahenabled:'TwoFactorEnabled',\n  twofactorenabled:'TwoFactorEnabled',\n  twofaenabled:'TwoFactorEnabled',"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed db.js!")
