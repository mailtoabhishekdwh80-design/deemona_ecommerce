with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\context\AuthContext.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()
for i in range(0, 100):
    print(f"{i+1}: {lines[i].rstrip()[:110]}")
