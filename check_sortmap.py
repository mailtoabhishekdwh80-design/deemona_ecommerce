with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()
for i, l in enumerate(lines):
    if "sortMap" in l and "newest" in l:
        print(f"{i+1}: {l.rstrip()}")
