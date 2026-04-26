with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "authenticate" in l and ("const " in l or "function" in l or "middleware" in l.lower()):
        for j in range(i, min(len(lines), i+30)):
            print(f"{j+1}: {lines[j].rstrip()[:120]}")
        break
