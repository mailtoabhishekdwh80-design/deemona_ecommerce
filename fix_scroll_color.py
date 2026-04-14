with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Change scrollbar color from orange to teal/cyan
code = code.replace(
    ".cat-scroll-bar::-webkit-scrollbar-thumb{background:#FF9900;border-radius:4px}.cat-scroll-bar::-webkit-scrollbar-thumb:hover{background:#e47911}",
    ".cat-scroll-bar::-webkit-scrollbar-thumb{background:linear-gradient(to right,#00b4d8,#7209b7);border-radius:4px}.cat-scroll-bar::-webkit-scrollbar-thumb:hover{background:linear-gradient(to right,#0096c7,#560bad)}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
