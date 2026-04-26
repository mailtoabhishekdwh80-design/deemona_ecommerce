import os
for root, dirs, files in os.walk(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src"):
    for f in files:
        if "login" in f.lower() and "admin" in root.lower():
            print(os.path.join(root, f))
            with open(os.path.join(root, f), encoding="utf-8") as fp:
                lines = fp.readlines()
            for i, l in enumerate(lines):
                if "localStorage" in l or "token" in l.lower() or "access" in l.lower():
                    print(f"  {i+1}: {l.rstrip()[:110]}")
