with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i in range(293, 340):
    print(f"{i+1}: {lines[i].rstrip()[:120]}")
