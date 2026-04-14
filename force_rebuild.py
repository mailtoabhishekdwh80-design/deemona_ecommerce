with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Make a real visible change - add version to category bar
code = code.replace(
    "// Mobile Menu v2 - navigate fix",
    "// Mobile Menu v3"
)

# Also change button text slightly to force bundle change
code = code.replace(
    ">☰ All\n          </button>",
    ">☰  All\n          </button>"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Done!")
