with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace("p.createdatAt DESC", "p.createdat DESC")
code = code.replace("p.IsFeatured DESC,p.ViewsCount DESC", "p.isfeatured DESC,p.viewscount DESC")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
