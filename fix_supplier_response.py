with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "r", encoding="utf-8") as f:
    code = f.read()

# Find the GET /suppliers/all response and ensure it uses ok() properly
# The ok() function should wrap it as {success:true, data: ...}
# But it seems to be returning {value:...} structure

# Replace any res.json({value:...}) with ok(res, ...)
import re
pattern = r"res\.json\(\{ value: rows \}\)"
if pattern in code:
    code = re.sub(pattern, "ok(res, rows)", code)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\inventory.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed supplier response format!")
