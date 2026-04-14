with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Show line 55
for i in range(52, 60):
    print(f"{i+1}: {lines[i].rstrip()}")
