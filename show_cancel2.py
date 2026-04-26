with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(453, 520):
    print(f"{i+1}: {lines[i].rstrip()[:120]}")
