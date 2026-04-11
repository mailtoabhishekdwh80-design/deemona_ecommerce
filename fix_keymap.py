with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add missing mappings
code = code.replace(
    "  failedattempts:'FailedAttempts',",
    "  failedattempts:'FailedAttempts',\n  failedloginattempts:'FailedAttempts',"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
