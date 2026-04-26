with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix the prop name mismatch - change svg to src
code = code.replace(
    "{m.logos.map((svg, i) => <LogoBadge key={i} svg={svg} />)}",
    "{m.logos.map((src, i) => <LogoBadge key={i} src={src} alt=\"Payment\" />)}"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed prop name mismatch!")
