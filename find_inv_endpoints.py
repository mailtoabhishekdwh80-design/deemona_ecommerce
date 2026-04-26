import os
routes_dir = r"C:\Deemona\Deemona_Backend\deemona-backend\routes"
for fname in os.listdir(routes_dir):
    if not fname.endswith('.js'): continue
    with open(os.path.join(routes_dir, fname), encoding="utf-8") as f:
        content = f.read()
    if "/inventory/summary" in content or "/inventory/suppliers" in content or "/inventory/alerts" in content:
        lines = content.split('\n')
        for i, l in enumerate(lines):
            if "/inventory/" in l and "router" in l:
                print(f"{fname} Line {i+1}: {l.strip()[:100]}")
