with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\commerce.js", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines):
    if "admin/orders" in l and "router" in l:
        for j in range(i, min(len(lines), i+40)):
            print(f"{j+1}: {lines[j].rstrip()[:120]}")
        break
