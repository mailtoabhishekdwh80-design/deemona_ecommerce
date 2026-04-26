import json

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\package.json", "r", encoding="utf-8") as f:
    pkg = json.load(f)

pkg["dependencies"]["resend"] = "^3.2.0"

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\package.json", "w", encoding="utf-8") as f:
    json.dump(pkg, f, indent=2)
print("package.json updated!")
