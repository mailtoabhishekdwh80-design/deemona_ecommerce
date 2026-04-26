with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix axios baseURL to use correct API URL
code = code.replace(
    'const api = axios.create({ baseURL: "/api" });',
    'const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "https://deemona-api.onrender.com/api" });'
)

# Also remove fallback values so real data shows
replacements = [
    ('s.totalrevenue||847500', 's.totalrevenue||0'),
    ('s.totalorders||284', 's.totalorders||0'),
    ('s.totalcustomers||1842', 's.totalcustomers||0'),
    ('s.avgordervalue||2984', 's.avgordervalue||0'),
    ('s.pendingorders||23', 's.pendingorders||0'),
    ('s.lowstockitems||12', 's.lowstockitems||0'),
]
for old, new in replacements:
    code = code.replace(old, new)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Dashboard.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
