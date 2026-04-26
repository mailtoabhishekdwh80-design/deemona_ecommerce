with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix: stats is the full response, summary is nested inside
code = code.replace(
    "setStats(dashRes.data?.data||{});",
    "setStats(dashRes.data?.data?.summary || dashRes.data?.data || {});"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
