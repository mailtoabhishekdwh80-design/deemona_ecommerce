import os
routes_dir = r"C:\Deemona\Deemona_Backend\deemona-backend\routes"
for fname in os.listdir(routes_dir):
    if not fname.endswith('.js'):
        continue
    with open(os.path.join(routes_dir, fname), encoding="utf-8") as f:
        lines = f.readlines()
    for i, l in enumerate(lines):
        if 'twofasecret' in l.lower() or 'TwoFASecret' in l or 'twofa_secret' in l.lower():
            print(f"{fname} Line {i+1}: {l.strip()[:100]}")
