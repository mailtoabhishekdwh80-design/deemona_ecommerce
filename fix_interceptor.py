with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix: retry on ANY 401, not just expired token message
code = code.replace(
    "    if (status === 401 && msg.includes('expired') && !original._retry) {",
    "    if (status === 401 && !original._retry) {"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\api\index.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
