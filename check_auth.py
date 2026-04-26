with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

print(f"Total lines: {len(lines)}")
for i, l in enumerate(lines):
    if "forgot" in l.lower() or "reset" in l.lower() or "password" in l.lower():
        print(f"{i+1}: {lines[i].rstrip()[:100]}")
