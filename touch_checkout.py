with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add a comment to force redeploy
code = code.replace(
    "const PAYMENT_METHODS = [",
    "// Payment methods with brand badges v2\nconst PAYMENT_METHODS = ["
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Checkout.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Done!")
