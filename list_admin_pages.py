import os
for root, dirs, files in os.walk(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin"):
    for f in files:
        print(os.path.join(root, f))
