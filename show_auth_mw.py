with open(r"C:\Deemona\Deemona_Backend\deemona-backend\middleware\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()
print(f"Total lines: {len(lines)}")
for i in range(0, 60):
    print(f"{i+1}: {lines[i].rstrip()[:120]}")
