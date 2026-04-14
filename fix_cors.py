with open(r"C:\Deemona\Deemona_Backend\deemona-backend\server.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add new frontend URL to CORS
code = code.replace(
    "https://deemona-frontend.onrender.com",
    "https://deemona-frontend.onrender.com, https://deemona-frontend-uee7.onrender.com"
)

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\server.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
