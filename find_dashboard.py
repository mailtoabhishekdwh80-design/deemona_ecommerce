import os
routes_dir = r"C:\Deemona\Deemona_Backend\deemona-backend\routes"
for fname in os.listdir(routes_dir):
    if not fname.endswith('.js'): continue
    with open(os.path.join(routes_dir, fname), encoding="utf-8") as f:
        lines = f.readlines()
    for i, l in enumerate(lines):
        if "admin/dashboard" in l and "router" in l:
            for j in range(i, min(len(lines), i+60)):
                print(f"{fname} {j+1}: {lines[j].rstrip()[:120]}")
            break
