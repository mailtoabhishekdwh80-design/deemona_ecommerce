import os
for root, dirs, files in os.walk(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src"):
    for f in files:
        if "admin" in f.lower() and "context" in f.lower() or "auth" in f.lower() and "admin" in root.lower():
            print(os.path.join(root, f))
