with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

# Add a comment at the top to force redeploy
if "// Supplier endpoints fixed" not in code:
    code = "// Supplier endpoints fixed\n" + code
    with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
        f.write(code)
    print("Added comment to force redeploy")
else:
    print("Already has comment")
