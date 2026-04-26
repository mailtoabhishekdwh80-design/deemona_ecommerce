import os
admin_dir = r"C:\Deemona\Deemona_Frontend\deemona-frontend\src"
for root, dirs, files in os.walk(admin_dir):
    for f in files:
        if "order" in f.lower() and "admin" in root.lower():
            print(os.path.join(root, f))
