with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace("p.createdat\n", "p.createdat ")
code = code.replace("newest:'p.createdatat", "newest:'p.createdat")
code = code.replace("'p.createdatat", "'p.createdat")

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\catalogue.js", "w", encoding="utf-8") as f:
    f.write(code)

# Verify
import re
matches = [l.strip() for l in code.split('\n') if 'createdat' in l.lower() and 'sort' in l.lower()]
for m in matches:
    print(m[:120])
