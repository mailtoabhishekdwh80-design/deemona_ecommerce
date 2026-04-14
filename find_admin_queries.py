with open(r"C:\Deemona\Deemona_Backend\deemona-backend\routes\auth.js", "r", encoding="utf-8") as f:
    code = f.read()

# Find and show all admin queries
lines = code.split('\n')
for i, l in enumerate(lines):
    if 'AdminUsers' in l and 'SELECT' in l:
        print(f"Line {i+1}: {l.strip()[:120]}")
