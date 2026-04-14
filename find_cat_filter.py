with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "category" in l.lower() and ("where" in l.lower() or "filter" in l.lower() or "param" in l.lower()):
        print(f"{i+1}: {lines[i].rstrip()[:120]}")
