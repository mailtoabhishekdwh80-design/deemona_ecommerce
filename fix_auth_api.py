with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Fix forgotPassword call - pass object not string
code = code.replace(
    "await AuthAPI.forgotPassword(form.email);",
    "await AuthAPI.forgotPassword({ email: form.email });"
)

# Fix resetPassword call - pass object not string
code = code.replace(
    "await AuthAPI.resetPassword(token, form.password);",
    "await AuthAPI.resetPassword(token, { password: form.password });"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Auth.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
