with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(85, 130):
    print(f"{i+1}: {lines[i].rstrip()[:120]}")
