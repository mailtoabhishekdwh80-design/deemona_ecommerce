import os
routes_dir = r"C:\Deemona\Deemona_Backend\deemona-backend\routes"
for fname in os.listdir(routes_dir):
    if not fname.endswith('.js'): continue
    with open(os.path.join(routes_dir, fname), encoding="utf-8") as f:
        lines = f.readlines()
    for i, l in enumerate(lines):
        if "inventory" in l.lower() and "router" in l.lower() and ("get" in l.lower() or "post" in l.lower()):
            print(f"{fname} Line {i+1}: {l.rstrip()[:100]}")
