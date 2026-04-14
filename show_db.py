with open(r"C:\Deemona\Deemona_Backend\deemona-backend\config\db.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(0, 40):
    print(f"{i+1}: {lines[i].rstrip()[:100]}")
