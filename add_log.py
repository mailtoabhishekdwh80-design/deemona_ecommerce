with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add console.log to force real change
code = code.replace(
    "export default function Navbar() {",
    "export default function Navbar() {\n  console.log('Navbar v3 - mobile menu fix loaded');"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\components\Navbar.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Done!")
