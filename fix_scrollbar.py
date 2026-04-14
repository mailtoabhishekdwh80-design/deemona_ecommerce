with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace(
    '`.cat-scroll-bar::-webkit-scrollbar{height:3px}.cat-scroll-bar::-webkit-scrollbar-track{background:#232F3E}.cat-scroll-bar::-webkit-scrollbar-thumb{background:#888;border-radius:4px}`',
    '`.cat-scroll-bar::-webkit-scrollbar{height:6px}.cat-scroll-bar::-webkit-scrollbar-track{background:#131921}.cat-scroll-bar::-webkit-scrollbar-thumb{background:#FF9900;border-radius:4px}.cat-scroll-bar::-webkit-scrollbar-thumb:hover{background:#e47911}`'
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
