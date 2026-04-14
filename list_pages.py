with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Check if Shop page exists
import os
src = r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages"
for f in os.listdir(src):
    print(f)
